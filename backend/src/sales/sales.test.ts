import bcrypt from "bcryptjs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import { allocateFefo } from "./service.js";
import type { SaleMedicine, SalesRepository } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const firstMedicineId = "00000000-0000-4000-8000-000000000101";
const secondMedicineId = "00000000-0000-4000-8000-000000000102";

async function createSalesFixture(role: UserRole = "kasir", medicines: SaleMedicine[] = []) {
  const account = {
    id: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
    name: "Pengguna Uji",
    username: "user_uji",
    passwordHash: await bcrypt.hash("correct-password", 4),
    role,
    isActive: true,
  } as const;
  const authRepository: AuthRepository = {
    findById: vi.fn(async (id) =>
      id === account.id ? { id: account.id, name: account.name, role: account.role } : null,
    ),
    findByUsername: vi.fn(async (username) => (username === account.username ? account : null)),
    recordFailedLogin: vi.fn(async () => undefined),
    recordLoginSuccess: vi.fn(async () => undefined),
  };
  const salesRepository: SalesRepository = {
    findMedicines: vi.fn(async (ids) => medicines.filter((medicine) => ids.includes(medicine.id))),
    createSale: vi.fn(async () => ({
      id: "00000000-0000-4000-8000-000000000301",
      invoiceNo: "00000000-0000-4000-8000-000000000301",
      createdAt: "2026-12-06T10:00:00.000Z",
      status: "selesai",
      total: 100,
      isSynthetic: false,
      items: [
        {
          medicineId: firstMedicineId,
          medicineName: "Obat Uji",
          unit: "tablet",
          qty: 1,
          unitPrice: 100,
          subtotal: 100,
        },
      ],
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
  const app = createApp({
    aiService: {} as never,
    authRepository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    insightsRepository: {} as never,
    inventoryRepository: {} as never,
    jwtSecret,
    salesRepository,
  });
  const accessToken = (
    await new AuthService(authRepository, jwtSecret).login(account.username, "correct-password")
  ).accessToken;

  return { accessToken, app, salesRepository };
}

describe("sales history endpoints", () => {
  it("limits cashier sales history to the authenticated cashier", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir");

    const response = await request(app)
      .get("/api/v1/sales?page=2&limit=5")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [], page: 2, limit: 5, total: 0 });
    expect(salesRepository.listSales).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      cashierId: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
    });
  });

  it("scopes cashier sale detail lookup to the authenticated cashier", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir");

    const response = await request(app)
      .get("/api/v1/sales/00000000-0000-4000-8000-000000000301")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(404);
    expect(salesRepository.findSaleById).toHaveBeenCalledWith(
      "00000000-0000-4000-8000-000000000301",
      "c371b03c-01cb-4d18-83ec-3189812e9dd9",
    );
  });

  it("restricts stock movement history to owner and admin", async () => {
    const admin = await createSalesFixture("admin");
    const allowedResponse = await request(admin.app)
      .get("/api/v1/sales/stock-movements")
      .set("Authorization", `Bearer ${admin.accessToken}`);

    expect(allowedResponse.status).toBe(200);
    expect(admin.salesRepository.listStockMovements).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
    });

    const cashier = await createSalesFixture("kasir");
    const forbiddenResponse = await request(cashier.app)
      .get("/api/v1/sales/stock-movements")
      .set("Authorization", `Bearer ${cashier.accessToken}`);

    expect(forbiddenResponse.status).toBe(403);
    expect(cashier.salesRepository.listStockMovements).not.toHaveBeenCalled();
  });

  it("rejects invalid date ranges for stock movement history", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("pemilik");

    const response = await request(app)
      .get("/api/v1/sales/stock-movements?from=2026-12-05&to=2026-12-04")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(salesRepository.listStockMovements).not.toHaveBeenCalled();
  });

  it("rejects impossible dates in stock movement filters", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("admin");

    const response = await request(app)
      .get("/api/v1/sales/stock-movements?from=2026-02-31")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(salesRepository.listStockMovements).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/sales/summary", () => {
  it("returns owner-only sales metrics for an inclusive date range", async () => {
    const owner = await createSalesFixture("pemilik");
    vi.mocked(owner.salesRepository.getSalesSummary).mockResolvedValueOnce({
      from: "2026-12-01",
      to: "2026-12-04",
      currency: "IDR",
      transactionCount: 2,
      unitsSold: 5,
      dataSource: "operational",
      revenue: 125000,
      cogs: 80000,
      grossProfit: 45000,
      grossMargin: 0.36,
      monthlyBreakdown: [
        {
          month: "2026-12-01",
          transactionCount: 2,
          unitsSold: 5,
          revenue: 125000,
          cogs: 80000,
          grossProfit: 45000,
          grossMargin: 0.36,
        },
      ],
    });

    const response = await request(owner.app)
      .get("/api/v1/sales/summary?from=2026-12-01&to=2026-12-04")
      .set("Authorization", `Bearer ${owner.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      from: "2026-12-01",
      to: "2026-12-04",
      currency: "IDR",
      transactionCount: 2,
      unitsSold: 5,
      dataSource: "operational",
      revenue: 125000,
      cogs: 80000,
      grossProfit: 45000,
      grossMargin: 0.36,
      monthlyBreakdown: [
        {
          month: "2026-12-01",
          transactionCount: 2,
          unitsSold: 5,
          revenue: 125000,
          cogs: 80000,
          grossProfit: 45000,
          grossMargin: 0.36,
        },
      ],
    });
    expect(owner.salesRepository.getSalesSummary).toHaveBeenCalledWith({
      from: "2026-12-01",
      to: "2026-12-04",
    });
  });

  it("rejects invalid date ranges and allows admins to query summaries", async () => {
    const owner = await createSalesFixture("pemilik");
    const invalidRange = await request(owner.app)
      .get("/api/v1/sales/summary?from=2026-12-05&to=2026-12-04")
      .set("Authorization", `Bearer ${owner.accessToken}`);
    expect(invalidRange.status).toBe(400);
    expect(owner.salesRepository.getSalesSummary).not.toHaveBeenCalled();

    const admin = await createSalesFixture("admin");
    const adminResponse = await request(admin.app)
      .get("/api/v1/sales/summary?from=2026-12-01&to=2026-12-04")
      .set("Authorization", `Bearer ${admin.accessToken}`);
    expect(adminResponse.status).toBe(200);
    expect(admin.salesRepository.getSalesSummary).toHaveBeenCalledWith({
      from: "2026-12-01",
      to: "2026-12-04",
    });
  });
});

describe("POST /api/v1/sales", () => {
  it("rejects carts with more than 100 items", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();
    const items = Array.from({ length: 101 }, () => ({ medicineId: firstMedicineId, qty: 1 }));

    const response = await request(app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "synthetic-sale-too-many-items")
      .send({ items });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(salesRepository.createSale).not.toHaveBeenCalled();
  });

  it("creates a sale for a cashier using an idempotency key", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();

    const response = await request(app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "synthetic-sale-001")
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: "00000000-0000-4000-8000-000000000301",
      invoiceNo: "00000000-0000-4000-8000-000000000301",
      createdAt: "2026-12-06T10:00:00.000Z",
      status: "selesai",
      total: 100,
      isSynthetic: false,
      items: [
        {
          medicineId: firstMedicineId,
          medicineName: "Obat Uji",
          unit: "tablet",
          qty: 1,
          unitPrice: 100,
          subtotal: 100,
        },
      ],
    });
    expect(salesRepository.createSale).toHaveBeenCalledWith({
      cashierId: "c371b03c-01cb-4d18-83ec-3189812e9dd9",
      idempotencyKey: "synthetic-sale-001",
      paymentMethod: "tunai",
      items: [{ medicineId: firstMedicineId, qty: 1 }],
    });
  });

  it("accepts a valid payment method and rejects unknown methods", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();

    const accepted = await request(app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "synthetic-sale-qris")
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }], paymentMethod: "qris" });
    expect(accepted.status).toBe(201);
    expect(salesRepository.createSale).toHaveBeenLastCalledWith(
      expect.objectContaining({ paymentMethod: "qris" }),
    );

    const rejected = await request(app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "synthetic-sale-invalid-method")
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }], paymentMethod: "kartu-kredit" });
    expect(rejected.status).toBe(400);
    expect(rejected.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns the same in-flight sale for concurrent idempotent requests", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();
    const inFlight = new Map<string, ReturnType<SalesRepository["createSale"]>>();
    let worked = 0;
    vi.mocked(salesRepository.createSale).mockImplementation(({ idempotencyKey }) => {
      const existing = inFlight.get(idempotencyKey);
      if (existing) return existing;
      const pending = (async () => {
        worked += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return {
          id: "00000000-0000-4000-8000-000000000301",
          invoiceNo: "00000000-0000-4000-8000-000000000301",
          createdAt: "2026-12-06T10:00:00.000Z",
          status: "selesai" as const,
          total: 100,
          isSynthetic: false,
          items: [],
        };
      })();
      inFlight.set(idempotencyKey, pending);
      return pending;
    });

    const [first, second] = await Promise.all([
      request(app)
        .post("/api/v1/sales")
        .set("Authorization", `Bearer ${accessToken}`)
        .set("Idempotency-Key", "synthetic-sale-concurrent")
        .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] }),
      request(app)
        .post("/api/v1/sales")
        .set("Authorization", `Bearer ${accessToken}`)
        .set("Idempotency-Key", "synthetic-sale-concurrent")
        .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] }),
    ]);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body).toEqual(second.body);
    expect(worked).toBe(1);
    expect(salesRepository.createSale).toHaveBeenCalledTimes(2);
  });

  it("requires an idempotency key and rejects other roles", async () => {
    const cashier = await createSalesFixture();
    const missingKeyResponse = await request(cashier.app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${cashier.accessToken}`)
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] });

    expect(missingKeyResponse.status).toBe(400);
    expect(missingKeyResponse.body.error.code).toBe("VALIDATION_ERROR");
    expect(cashier.salesRepository.createSale).not.toHaveBeenCalled();

    const admin = await createSalesFixture("admin");
    const forbiddenResponse = await request(admin.app)
      .post("/api/v1/sales")
      .set("Authorization", `Bearer ${admin.accessToken}`)
      .set("Idempotency-Key", "synthetic-sale-002")
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] });

    expect(forbiddenResponse.status).toBe(403);
    expect(forbiddenResponse.body.error.code).toBe("FORBIDDEN");
    expect(admin.salesRepository.createSale).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/sales/validate", () => {
  it("calculates subtotals and total using prices from the repository", async () => {
    const medicines: SaleMedicine[] = [
      {
        id: firstMedicineId,
        name: "Obat Pertama",
        unit: "tablet",
        sellingPrice: "1250.00",
        isActive: true,
      },
      {
        id: secondMedicineId,
        name: "Obat Kedua",
        unit: "botol",
        sellingPrice: "100.30",
        isActive: true,
      },
    ];
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir", medicines);

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 2 },
          { medicineId: secondMedicineId, qty: 3 },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      valid: true,
      items: [
        { medicineId: firstMedicineId, qty: 2, unitPrice: 1250, subtotal: 2500 },
        { medicineId: secondMedicineId, qty: 3, unitPrice: 100.3, subtotal: 300.9 },
      ],
      total: 2800.9,
    });
    expect(salesRepository.findMedicines).toHaveBeenCalledWith([firstMedicineId, secondMedicineId]);
  });

  it("rejects empty, nonpositive, and over-limit quantities", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();
    const requests = [
      { items: [] },
      { items: [{ medicineId: firstMedicineId, qty: 0 }] },
      { items: [{ medicineId: firstMedicineId, qty: 101 }] },
    ];

    for (const body of requests) {
      const response = await request(app)
        .post("/api/v1/sales/validate")
        .set("Authorization", `Bearer ${accessToken}`)
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });

  it("rejects duplicate medicine ids and client-supplied prices", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture();

    const duplicateResponse = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 1 },
          { medicineId: firstMedicineId, qty: 2 },
        ],
      });
    expect(duplicateResponse.status).toBe(400);
    expect(duplicateResponse.body.error.code).toBe("VALIDATION_ERROR");

    const clientPriceResponse = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ items: [{ medicineId: firstMedicineId, qty: 1, unitPrice: 1 }] });
    expect(clientPriceResponse.status).toBe(400);
    expect(clientPriceResponse.body.error.code).toBe("VALIDATION_ERROR");
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });

  it("rejects missing or inactive medicines without exposing which condition failed", async () => {
    const medicines: SaleMedicine[] = [
      {
        id: firstMedicineId,
        name: "Obat Pertama",
        unit: "tablet",
        sellingPrice: "1250.00",
        isActive: false,
      },
    ];
    const { accessToken, app, salesRepository } = await createSalesFixture("kasir", medicines);

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        items: [
          { medicineId: firstMedicineId, qty: 1 },
          { medicineId: secondMedicineId, qty: 1 },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toHaveLength(2);
    expect(salesRepository.findMedicines).toHaveBeenCalledOnce();
  });

  it("allows only cashiers to validate sales", async () => {
    const { accessToken, app, salesRepository } = await createSalesFixture("admin");

    const response = await request(app)
      .post("/api/v1/sales/validate")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ items: [{ medicineId: firstMedicineId, qty: 1 }] });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(salesRepository.findMedicines).not.toHaveBeenCalled();
  });
});

describe("FEFO batch allocation", () => {
  it("uses the earliest unexpired synthetic batches first", () => {
    const allocations = allocateFefo(
      4,
      [
        {
          id: "batch-later",
          medicineId: firstMedicineId,
          qtyOnHand: 5,
          unitCost: "700.00",
          expiresOn: "2027-12-31",
          isSynthetic: true,
        },
        {
          id: "batch-expired",
          medicineId: firstMedicineId,
          qtyOnHand: 50,
          unitCost: "600.00",
          expiresOn: "2026-12-03",
          isSynthetic: true,
        },
        {
          id: "batch-earlier",
          medicineId: firstMedicineId,
          qtyOnHand: 2,
          unitCost: "650.00",
          expiresOn: "2027-09-30",
          isSynthetic: true,
        },
      ],
      "2026-12-04",
      firstMedicineId,
    );

    expect(allocations).toEqual([
      { batchId: "batch-earlier", medicineId: firstMedicineId, qty: 2, unitCost: "650.00" },
      { batchId: "batch-later", medicineId: firstMedicineId, qty: 2, unitCost: "700.00" },
    ]);
  });

  it("rejects a synthetic sale when unexpired stock is insufficient", () => {
    expect(() =>
      allocateFefo(
        3,
        [
          {
            id: "batch-expired",
            medicineId: firstMedicineId,
            qtyOnHand: 25,
            unitCost: "700.00",
            expiresOn: "2026-12-03",
            isSynthetic: true,
          },
        ],
        "2026-12-04",
        firstMedicineId,
      ),
    ).toThrow("Stok tidak mencukupi atau batch yang tersedia sudah kedaluwarsa");
  });
});
