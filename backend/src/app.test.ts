import request from "supertest";
import { SignJWT } from "jose";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import { Pool } from "pg";
import { RealtimeHub } from "./realtime/hub.js";
import type { AuthRepository } from "./auth/types.js";
import type { InventoryRepository } from "./inventory/types.js";
import type { InsightsRepository } from "./insights/types.js";
import type { SalesRepository } from "./sales/types.js";

const authRepository: AuthRepository = {
  findById: vi.fn(async () => null),
  findByUsername: vi.fn(async () => null),
  recordFailedLogin: vi.fn(async () => undefined),
  recordLoginSuccess: vi.fn(async () => undefined),
};
const salesRepository: SalesRepository = {
  findMedicines: vi.fn(async () => []),
  createSale: vi.fn(async () => ({
    id: "00000000-0000-4000-8000-000000000301",
    invoiceNo: "00000000-0000-4000-8000-000000000301",
    createdAt: "2026-12-06T10:00:00.000Z",
    status: "selesai" as const,
    total: 0,
    isSynthetic: false,
    items: [],
  })),
  listSales: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
  getSalesSummary: vi.fn(async ({ from, to }) => ({
    from,
    to,
    currency: "IDR" as const,
    transactionCount: 0,
    unitsSold: 0,
    dataSource: "empty" as const,
    revenue: 0,
    cogs: 0,
    grossProfit: 0,
    grossMargin: null,
    monthlyBreakdown: [],
  })),
  findSaleById: vi.fn(async () => null),
  listStockMovements: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
};
const inventoryRepository: InventoryRepository = {
  listCategories: vi.fn(async () => []),
  createCategory: vi.fn(async (name) => ({ id: "category-id", name })),
  updateCategory: vi.fn(async () => null),
  listSuppliers: vi.fn(async () => []),
  createSupplier: vi.fn(async (name) => ({ id: "supplier-id", name, isActive: true })),
  updateSupplier: vi.fn(async () => null),
  listMedicines: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
  listStock: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
  createMedicine: vi.fn(async (input) => ({
    id: "medicine-id",
    categoryId: input.categoryId,
    categoryName: "Kategori",
    name: input.name,
    unit: input.unit,
    sellingPrice: input.sellingPrice,
    isActive: true,
    isSynthetic: input.isSynthetic,
  })),
  updateMedicine: vi.fn(async () => null),
  listPriceHistory: vi.fn(async (_id, page, limit) => ({ items: [], page, limit, total: 0 })),
  createGoodsReceipt: vi.fn(async (input) => ({
    id: "receipt-id",
    invoiceNo: input.invoiceNo,
    items: [],
  })),
  listReceipts: vi.fn(),
  findReceiptById: vi.fn(),
  createStockAdjustment: vi.fn(),
  listStockMovements: vi.fn(),
  listExpiringBatches: vi.fn(async () => []),
};
const insightsRepository: InsightsRepository = {
  getTopSelling: vi.fn(async () => ({ available: false, generatedAt: null, items: [] })),
  getForecast: vi.fn(async () => ({ available: false as const, generatedAt: null, items: [] })),
  getRestockRecommendations: vi.fn(async () => ({
    available: false as const,
    generatedAt: null,
    items: [] as const,
  })),
  getPembukuanRows: vi.fn(async () => []),
};

function createTestApp(checkDatabase: () => Promise<void>, pool?: Pool) {
  return createApp({
    aiService: { serviceUrl: "", serviceToken: "", timeoutMs: 1_000 },
    authRepository,
    checkDatabase,
    frontendOrigin: "http://localhost:5173",
    insightsRepository,
    inventoryRepository,
    jwtSecret: "0123456789abcdef0123456789abcdef",
    salesRepository,
    pool,
  });
}

describe("system endpoints", () => {
  it("serves liveness without depending on the database", async () => {
    const checkDatabase = vi.fn<() => Promise<void>>();
    const response = await request(createTestApp(checkDatabase)).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(checkDatabase).not.toHaveBeenCalled();
  });

  it("reports readiness only when the database check succeeds", async () => {
    const checkDatabase = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const app = createTestApp(checkDatabase);

    await expect(request(app).get("/api/v1/ready")).resolves.toMatchObject({
      status: 200,
      body: { status: "ready" },
    });

    checkDatabase.mockRejectedValueOnce(new Error("database unavailable"));
    await expect(request(app).get("/api/v1/ready")).resolves.toMatchObject({
      status: 503,
      body: { status: "not_ready" },
    });
  });

  it("keeps health and readiness public when audit routes are mounted", async () => {
    const pool = new Pool();
    try {
      const app = createTestApp(async () => undefined, pool);

      expect((await request(app).get("/api/v1/health")).status).toBe(200);
      expect((await request(app).get("/api/v1/ready")).status).toBe(200);
      expect((await request(app).get("/api/v1/audit/logs")).status).toBe(401);
    } finally {
      await pool.end();
    }
  });

  it("returns a validation error for malformed JSON", async () => {
    const response = await request(createTestApp(async () => undefined))
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 413 for an oversized JSON body", async () => {
    const response = await request(createTestApp(async () => undefined))
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send({ padding: "x".repeat(120_000) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("authenticates realtime clients and broadcasts successful data writes", async () => {
    const userId = "00000000-0000-4000-8000-000000000401";
    const jwtSecret = "0123456789abcdef0123456789abcdef";
    const hub = new RealtimeHub();
    const publish = vi.spyOn(hub, "publish");
    const authenticatedRepository: AuthRepository = {
      ...authRepository,
      findById: vi.fn(async (id) =>
        id === userId ? { id, name: "Admin", role: "admin" as const } : null,
      ),
    };
    const app = createApp({
      aiService: { serviceUrl: "", serviceToken: "", timeoutMs: 1_000 },
      authRepository: authenticatedRepository,
      checkDatabase: async () => undefined,
      frontendOrigin: "http://localhost:5173",
      insightsRepository,
      inventoryRepository,
      jwtSecret,
      realtimeHub: hub,
      salesRepository,
    });
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("apotek-sync-ai")
      .setAudience("apotek-sync-ai-api")
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(new TextEncoder().encode(jwtSecret));

    const unauthenticated = await request(app).get("/api/v1/events");
    expect(unauthenticated.status).toBe(401);

    const invalidWrite = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "" });
    expect(invalidWrite.status).toBe(400);
    expect(publish).not.toHaveBeenCalled();

    const response = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Analgesik" });

    expect(response.status).toBe(201);
    expect(publish).toHaveBeenCalledOnce();
    hub.closeAll();
  });
});
