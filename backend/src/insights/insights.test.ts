import bcrypt from "bcryptjs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import type { InventoryRepository } from "../inventory/types.js";
import type { SalesRepository } from "../sales/types.js";
import type {
  ForecastResult,
  InsightsRepository,
  RestockResult,
  TopSellingResult,
} from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const userId = "c371b03c-01cb-4d18-83ec-3189812e9dd9";

const emptyInsights = {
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
};

async function createInsightsFixture(role: UserRole = "pemilik") {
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
      id === account.id ? { id: account.id, name: account.name, role: account.role } : null,
    ),
    findByUsername: vi.fn(async (username) => (username === account.username ? account : null)),
    recordFailedLogin: vi.fn(async () => undefined),
    recordLoginSuccess: vi.fn(async () => undefined),
  };
  const salesRepository: SalesRepository = {
    findMedicines: vi.fn(async () => []),
    createSale: vi.fn(async () => ({
      id: "sale-id",
      invoiceNo: "sale-id",
      createdAt: "2026-12-01T10:00:00.000Z",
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
    listReceipts: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    findReceiptById: vi.fn(async () => null),
    createStockAdjustment: vi.fn(async () => ({
      batchId: "batch-id",
      medicineId: "medicine-id",
      batchNumber: "batch-001",
      qtyBefore: 0,
      qtyAfter: 0,
      delta: 0,
    })),
    listStockMovements: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    listExpiringBatches: vi.fn(async () => []),
  };
  const insightsRepository: InsightsRepository = {
    getTopSelling: emptyInsights.getTopSelling,
    getForecast: emptyInsights.getForecast,
    getRestockRecommendations: emptyInsights.getRestockRecommendations,
    getPembukuanRows: emptyInsights.getPembukuanRows,
  };
  const app = createApp({
    aiService: { serviceUrl: "", serviceToken: "", timeoutMs: 1_000 },
    authRepository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    insightsRepository,
    inventoryRepository,
    jwtSecret,
    salesRepository,
  });
  const accessToken = (
    await new AuthService(authRepository, jwtSecret).login(account.username, "correct-password")
  ).accessToken;
  return { accessToken, app, insightsRepository };
}

describe("insights endpoints", () => {
  it("rejects unauthenticated access", async () => {
    const { app } = await createInsightsFixture();

    const response = await request(app).get("/api/v1/insights/top-selling?month=2026-12");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("restricts insights and export to owners and admins", async () => {
    const { accessToken, app, insightsRepository } = await createInsightsFixture("kasir");

    for (const path of [
      "/api/v1/insights/top-selling?month=2026-12",
      "/api/v1/insights/forecast?month=2027-01",
      "/api/v1/insights/restock-recommendations",
      "/api/v1/export/pembukuan.csv?from=2026-12-01&to=2026-12-31",
    ]) {
      const response = await request(app).get(path).set("Authorization", `Bearer ${accessToken}`);
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe("FORBIDDEN");
    }
    expect(insightsRepository.getTopSelling).not.toHaveBeenCalled();
    expect(insightsRepository.getPembukuanRows).not.toHaveBeenCalled();
  });

  it("returns available:false while analytics is empty", async () => {
    const { accessToken, app } = await createInsightsFixture("admin");

    const topSelling = await request(app)
      .get("/api/v1/insights/top-selling?month=2026-12")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(topSelling.status).toBe(200);
    expect(topSelling.body).toEqual({ available: false, generatedAt: null, items: [] });

    const forecast = await request(app)
      .get("/api/v1/insights/forecast?month=2027-01")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(forecast.status).toBe(200);
    expect(forecast.body).toEqual({ available: false, generatedAt: null, items: [] });

    const restock = await request(app)
      .get("/api/v1/insights/restock-recommendations")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(restock.status).toBe(200);
    expect(restock.body).toEqual({ available: false, generatedAt: null, items: [] });
  });

  it("passes query parameters to the repository and returns available data", async () => {
    const { accessToken, app, insightsRepository } = await createInsightsFixture();
    vi.mocked(insightsRepository.getTopSelling).mockResolvedValueOnce({
      available: true,
      month: "2026-12",
      generatedAt: "2026-12-08T02:00:00.000Z",
      items: [
        {
          medicineId: "00000000-0000-4000-8000-000000000201",
          medicineName: "Paracetamol 500mg",
          categoryName: "Umum",
          unitsSold: 80,
          revenue: 400000,
          shareOfRevenue: 0.18,
        },
      ],
    });

    const response = await request(app)
      .get("/api/v1/insights/top-selling?month=2026-12&limit=5")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(insightsRepository.getTopSelling).toHaveBeenCalledWith("2026-12", 5);
    expect(response.body.available).toBe(true);
    expect(response.body.items[0]).toEqual({
      medicineId: "00000000-0000-4000-8000-000000000201",
      medicineName: "Paracetamol 500mg",
      categoryName: "Umum",
      unitsSold: 80,
      revenue: 400000,
      shareOfRevenue: 0.18,
    });
  });

  it("validates month parameters", async () => {
    const { accessToken, app } = await createInsightsFixture();

    const response = await request(app)
      .get("/api/v1/insights/top-selling?month=2026-13")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("pembukuan export", () => {
  it("returns JSON rows for the requested range", async () => {
    const { accessToken, app, insightsRepository } = await createInsightsFixture();
    vi.mocked(insightsRepository.getPembukuanRows).mockResolvedValueOnce([
      {
        tanggal: "2026-12-01",
        namaObat: "Paracetamol 500mg",
        terjual: 3,
        sisaStok: 10,
        pemasukan: 15000,
      },
    ]);

    const response = await request(app)
      .get("/api/v1/export/pembukuan?from=2026-12-01&to=2026-12-31")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(insightsRepository.getPembukuanRows).toHaveBeenCalledWith("2026-12-01", "2026-12-31");
    expect(response.body).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      items: [
        {
          tanggal: "2026-12-01",
          namaObat: "Paracetamol 500mg",
          terjual: 3,
          sisaStok: 10,
          pemasukan: 15000,
        },
      ],
    });
  });

  it("returns the contracted CSV format with attachment headers", async () => {
    const { accessToken, app, insightsRepository } = await createInsightsFixture();
    vi.mocked(insightsRepository.getPembukuanRows).mockResolvedValueOnce([
      {
        tanggal: "2026-12-01",
        namaObat: "Paracetamol 500mg",
        terjual: 3,
        sisaStok: 10,
        pemasukan: 15000,
      },
      {
        tanggal: "2026-12-01",
        namaObat: 'Obat "A", sirup',
        terjual: 1,
        sisaStok: 5,
        pemasukan: 12000,
      },
    ]);

    const response = await request(app)
      .get("/api/v1/export/pembukuan.csv?from=2026-12-01&to=2026-12-31")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("text/csv; charset=utf-8");
    expect(response.headers["content-disposition"]).toBe(
      'attachment; filename="pembukuan-2026-12-01_2026-12-31.csv"',
    );
    expect(insightsRepository.getPembukuanRows).toHaveBeenCalledWith("2026-12-01", "2026-12-31");
    expect(response.text).toBe(
      "tanggal,nama_obat,terjual,sisa_stok,pemasukan\r\n" +
        "2026-12-01,Paracetamol 500mg,3,10,15000\r\n" +
        '2026-12-01,"Obat ""A"", sirup",1,5,12000\r\n',
    );
  });

  it("neutralizes CSV formula injection in medicine names", async () => {
    const { accessToken, app, insightsRepository } = await createInsightsFixture();
    vi.mocked(insightsRepository.getPembukuanRows).mockResolvedValueOnce([
      {
        tanggal: "2026-12-01",
        namaObat: '=HYPERLINK("http://contoh","Obat")',
        terjual: 1,
        sisaStok: 5,
        pemasukan: 12000,
      },
    ]);

    const response = await request(app)
      .get("/api/v1/export/pembukuan.csv?from=2026-12-01&to=2026-12-31")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.text).toContain(
      `2026-12-01,"'=HYPERLINK(""http://contoh"",""Obat"")",1,5,12000`,
    );
  });

  it("returns only the header for an empty period", async () => {
    const { accessToken, app } = await createInsightsFixture();

    const response = await request(app)
      .get("/api/v1/export/pembukuan.csv?from=2026-01-01&to=2026-01-31")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.text).toBe("tanggal,nama_obat,terjual,sisa_stok,pemasukan\r\n");
  });

  it("rejects invalid date ranges", async () => {
    const { accessToken, app } = await createInsightsFixture();

    const malformed = await request(app)
      .get("/api/v1/export/pembukuan.csv?from=2026-12-01&to=bukan-tanggal")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(malformed.status).toBe(400);

    const reversed = await request(app)
      .get("/api/v1/export/pembukuan.csv?from=2026-12-31&to=2026-12-01")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(reversed.status).toBe(400);
  });
});
