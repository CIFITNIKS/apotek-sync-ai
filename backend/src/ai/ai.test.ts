import bcrypt from "bcryptjs";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import type { InventoryRepository } from "../inventory/types.js";
import type { ForecastResult, RestockResult, TopSellingResult } from "../insights/types.js";
import type { SalesRepository } from "../sales/types.js";
import type { AiServiceConfig } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const userId = "c371b03c-01cb-4d18-83ec-3189812e9dd9";

const offlineAi: AiServiceConfig = {
  serviceUrl: "",
  serviceToken: "",
  timeoutMs: 1_000,
};

const inventoryRepository: InventoryRepository = {
  listCategories: vi.fn(async () => []),
  createCategory: vi.fn(async (name) => ({ id: "category-id", name })),
  updateCategory: vi.fn(async () => null),
  listSuppliers: vi.fn(async () => []),
  createSupplier: vi.fn(async (name) => ({
    id: "supplier-id",
    name,
    isActive: true,
  })),
  updateSupplier: vi.fn(async () => null),
  listMedicines: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
  listStock: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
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
  listPriceHistory: vi.fn(async () => ({
    items: [],
    page: 1,
    limit: 20,
    total: 0,
  })),
  createGoodsReceipt: vi.fn(async (input) => ({
    id: "receipt-id",
    invoiceNo: input.invoiceNo,
    items: [],
  })),
  listReceipts: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
  findReceiptById: vi.fn(async () => null),
  createStockAdjustment: vi.fn(async (input) => ({
    batchId: input.batchId,
    medicineId: "medicine-id",
    batchNumber: "batch-number",
    qtyBefore: 0,
    qtyAfter: input.qtyPhysical,
    delta: input.qtyPhysical,
  })),
  listStockMovements: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
  listExpiringBatches: vi.fn(async () => []),
};

const salesRepository: SalesRepository = {
  findMedicines: vi.fn(async () => []),
  createSale: vi.fn(async () => ({
    id: "sale-id",
    invoiceNo: "sale-id",
    status: "selesai" as const,
    total: 0,
    isSynthetic: false,
    createdAt: "2025-01-01T00:00:00.000Z",
    items: [],
  })),
  listSales: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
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
  listStockMovements: vi.fn(async ({ page, limit }) => ({
    items: [],
    page,
    limit,
    total: 0,
  })),
};

async function createAiFixture(role: UserRole = "kasir", aiService: AiServiceConfig = offlineAi) {
  const account = {
    id: userId,
    name: "Pengguna Uji",
    username: "user_uji",
    passwordHash: await bcrypt.hash("correct-password", 4),
    role,
    isActive: true,
  } as const;

  const authRepository: AuthRepository = {
    findById: vi.fn(async (id) =>
      id === account.id
        ? {
            id: account.id,
            name: account.name,
            role: account.role,
          }
        : null,
    ),
    findByUsername: vi.fn(async (username) => (username === account.username ? account : null)),
    recordFailedLogin: vi.fn(async () => undefined),
    recordLoginSuccess: vi.fn(async () => undefined),
  };

  const app = createApp({
    aiService,
    authRepository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    insightsRepository: {
      getTopSelling: vi.fn(async (): Promise<TopSellingResult> => ({
        available: false,
        generatedAt: null,
        items: [],
      })),
      getForecast: vi.fn(async (): Promise<ForecastResult> => ({
        available: false,
        generatedAt: null,
        items: [],
      })),
      getRestockRecommendations: vi.fn(async (): Promise<RestockResult> => ({
        available: false,
        generatedAt: null,
        items: [],
      })),
      getPembukuanRows: vi.fn(async () => []),
    },
    inventoryRepository,
    jwtSecret,
    salesRepository,
  });

  const accessToken = (
    await new AuthService(authRepository, jwtSecret).login(account.username, "correct-password")
  ).accessToken;

  return { accessToken, app };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /ai/chat", () => {
  it("requires authentication", async () => {
    const { app } = await createAiFixture();

    const response = await request(app).post("/api/v1/ai/chat").send({ question: "Stok berapa?" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("rejects cashier access to operational AI answers", async () => {
    const { accessToken, app } = await createAiFixture("kasir");

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Berapa omzet bulan ini?" });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects an empty question", async () => {
    const { accessToken, app } = await createAiFixture("pemilik");

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "  " });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("answers service_unavailable while FastAPI is not configured", async () => {
    const { accessToken, app } = await createAiFixture("pemilik");

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Stok Paracetamol berapa?" });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "service_unavailable",
      message: "Layanan asisten AI belum terpasang.",
    });
  });

  it("proxies the question to FastAPI with the service token", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        status: "ok",
        intent: "stok",
        confidence: 0.91,
        answer: "Stok Paracetamol 500mg saat ini 30 papan.",
        sources: [],
      }),
    }));

    vi.stubGlobal("fetch", fetchMock);

    const { accessToken, app } = await createAiFixture("pemilik", {
      serviceUrl: "http://ai-service.local/chat",
      serviceToken: "secret-token",
      timeoutMs: 1_000,
    });

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Stok Paracetamol berapa?" });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.answer).toBe("Stok Paracetamol 500mg saat ini 30 papan.");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];

    expect(url).toBe("http://ai-service.local/chat");
    expect(init?.headers).toEqual({
      "Content-Type": "application/json",
      "X-Service-Token": "secret-token",
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      question: "Stok Paracetamol berapa?",
      userId,
      userRole: "pemilik",
      locale: "id-ID",
    });
  });

  it("maps an upstream outage to service_unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    const { accessToken, app } = await createAiFixture("pemilik", {
      serviceUrl: "http://ai-service.local/chat",
      serviceToken: "secret-token",
      timeoutMs: 1_000,
    });

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Berapa omzet kemarin?" });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "service_unavailable",
      message: "Layanan asisten AI sedang tidak dapat dihubungi, coba lagi nanti.",
    });
  });

  it("maps an upstream timeout to timeout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation was aborted.", "TimeoutError");
      }),
    );

    const { accessToken, app } = await createAiFixture("pemilik", {
      serviceUrl: "http://ai-service.local/chat",
      serviceToken: "secret-token",
      timeoutMs: 1_000,
    });

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Berapa omzet kemarin?" });

    expect(response.status).toBe(504);
    expect(response.body).toEqual({
      status: "timeout",
      message: "Layanan analisis sedang sibuk, coba lagi sebentar.",
    });
  });

  it("answers service_unavailable when FastAPI returns an error status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    );

    const { accessToken, app } = await createAiFixture("pemilik", {
      serviceUrl: "http://ai-service.local/chat",
      serviceToken: "secret-token",
      timeoutMs: 1_000,
    });

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ question: "Berapa omzet kemarin?" });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "service_unavailable",
      message: "Layanan asisten AI sedang tidak dapat dihubungi, coba lagi nanti.",
    });
  });
});
