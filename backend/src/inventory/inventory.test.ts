import bcrypt from "bcryptjs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { AuthService } from "../auth/service.js";
import type { AuthRepository, UserRole } from "../auth/types.js";
import type { SalesRepository } from "../sales/types.js";
import type { InventoryRepository } from "./types.js";

const jwtSecret = "0123456789abcdef0123456789abcdef";
const userId = "c371b03c-01cb-4d18-83ec-3189812e9dd9";
const categoryId = "00000000-0000-4000-8000-000000000101";
const supplierId = "00000000-0000-4000-8000-000000000102";
const medicineId = "00000000-0000-4000-8000-000000000103";
const batchId = "00000000-0000-4000-8000-000000000105";

async function createInventoryFixture(role: UserRole = "admin") {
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
  const inventoryRepository: InventoryRepository = {
    listCategories: vi.fn(async () => [{ id: categoryId, name: "Sintetis" }]),
    createCategory: vi.fn(async (name) => ({ id: categoryId, name })),
    updateCategory: vi.fn(async () => null),
    listSuppliers: vi.fn(async () => []),
    createSupplier: vi.fn(async (name) => ({ id: supplierId, name, isActive: true })),
    updateSupplier: vi.fn(async () => null),
    listMedicines: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    listStock: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    createMedicine: vi.fn(async (input) => ({
      id: medicineId,
      categoryId: input.categoryId,
      categoryName: "Sintetis",
      name: input.name,
      unit: input.unit,
      sellingPrice: input.sellingPrice,
      isActive: true,
      isSynthetic: input.isSynthetic,
    })),
    updateMedicine: vi.fn(async () => null),
    listPriceHistory: vi.fn(async (_id, page, limit) => ({ items: [], page, limit, total: 0 })),
    createGoodsReceipt: vi.fn(async (input) => ({
      id: "00000000-0000-4000-8000-000000000104",
      invoiceNo: input.invoiceNo,
      items: [],
    })),
    listReceipts: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    findReceiptById: vi.fn(async () => null),
    createStockAdjustment: vi.fn(async (input) => ({
      batchId: input.batchId,
      medicineId,
      batchNumber: "BATCH-UJI",
      qtyBefore: input.qtyPhysical,
      qtyAfter: input.qtyPhysical,
      delta: 0,
    })),
    updateBatchExpiry: vi.fn(async (id, input) => ({
      batchId: id,
      medicineId,
      batchNumber: "BATCH-UJI",
      expiresOnBefore: "2027-01-31",
      expiresOnAfter: input.expiresOn,
      changed: true,
    })),
    listStockMovements: vi.fn(async ({ page, limit }) => ({ items: [], page, limit, total: 0 })),
    listExpiringBatches: vi.fn(async () => []),
  };
  const salesRepository: SalesRepository = {
    findMedicines: vi.fn(async () => []),
    createSale: vi.fn(async () => ({
      id: "sale-id",
      invoiceNo: "sale-id",
      status: "selesai",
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
  const app = createApp({
    authRepository,
    checkDatabase: async () => undefined,
    frontendOrigin: "http://localhost:5173",
    inventoryRepository,
    jwtSecret,
    salesRepository,
  });
  const accessToken = (
    await new AuthService(authRepository, jwtSecret).login(account.username, "correct-password")
  ).accessToken;
  return { accessToken, app, inventoryRepository };
}

describe("inventory endpoints", () => {
  it("allows authenticated cashiers to search the medicine catalog", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");

    const response = await request(app)
      .get("/api/v1/medicines?search=synthetic&page=2&limit=5")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(inventoryRepository.listMedicines).toHaveBeenCalledWith({
      search: "synthetic",
      activeOnly: false,
      page: 2,
      limit: 5,
    });
  });

  it("restricts master data changes and receipt creation to managers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");

    const medicineResponse = await request(app)
      .post("/api/v1/medicines")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        categoryId,
        name: "Obat Uji [SINTETIS]",
        unit: "tablet",
        sellingPrice: 1200,
        isSynthetic: true,
      });
    const receiptResponse = await request(app)
      .post("/api/v1/receipts")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        supplierId,
        invoiceNo: "INV-SINTETIS-01",
        isSynthetic: true,
        items: [
          {
            medicineId,
            batchNumber: "BATCH-SINTETIS-01",
            qty: 5,
            unitCost: 700,
            expiresOn: "2027-12-31",
          },
        ],
      });

    expect(medicineResponse.status).toBe(403);
    expect(receiptResponse.status).toBe(403);
    expect(inventoryRepository.createMedicine).not.toHaveBeenCalled();
    expect(inventoryRepository.createGoodsReceipt).not.toHaveBeenCalled();
  });

  it("updates category names for managers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");
    vi.mocked(inventoryRepository.updateCategory).mockResolvedValueOnce({
      id: categoryId,
      name: "Kategori Baru",
    });

    const response = await request(app)
      .patch(`/api/v1/categories/${categoryId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Kategori Baru" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: categoryId, name: "Kategori Baru" });
    expect(inventoryRepository.updateCategory).toHaveBeenCalledWith(
      categoryId,
      "Kategori Baru",
      expect.any(String),
    );
  });

  it("allows managers to rename or deactivate a supplier", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("pemilik");
    vi.mocked(inventoryRepository.updateSupplier).mockResolvedValueOnce({
      id: supplierId,
      name: "Pemasok Nonaktif",
      isActive: false,
    });

    const response = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Pemasok Nonaktif", isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: supplierId,
      name: "Pemasok Nonaktif",
      isActive: false,
    });
    expect(inventoryRepository.updateSupplier).toHaveBeenCalledWith(
      supplierId,
      {
        name: "Pemasok Nonaktif",
        isActive: false,
      },
      expect.any(String),
    );
  });

  it("allows managers to update medicine fields and deactivate it", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");
    vi.mocked(inventoryRepository.updateMedicine).mockResolvedValueOnce({
      id: medicineId,
      categoryId,
      categoryName: "Sintetis",
      name: "Obat Nonaktif",
      unit: "tablet",
      sellingPrice: 1200,
      isActive: false,
      isSynthetic: true,
    });

    const response = await request(app)
      .patch(`/api/v1/medicines/${medicineId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Obat Nonaktif", unit: "tablet", isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: medicineId,
      name: "Obat Nonaktif",
      isActive: false,
    });
    expect(inventoryRepository.updateMedicine).toHaveBeenCalledWith(
      medicineId,
      { name: "Obat Nonaktif", unit: "tablet", isActive: false },
      userId,
    );
  });

  it("rejects master updates from cashiers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");
    const responses = await Promise.all([
      request(app)
        .patch(`/api/v1/categories/${categoryId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ name: "Tidak Diizinkan" }),
      request(app)
        .patch(`/api/v1/suppliers/${supplierId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ isActive: false }),
      request(app)
        .patch(`/api/v1/medicines/${medicineId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ isActive: false }),
    ]);

    expect(responses.map((response) => response.status)).toEqual([403, 403, 403]);
    expect(inventoryRepository.updateCategory).not.toHaveBeenCalled();
    expect(inventoryRepository.updateSupplier).not.toHaveBeenCalled();
    expect(inventoryRepository.updateMedicine).not.toHaveBeenCalled();
  });

  it("rejects invalid receipt quantities and dates before repository access", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture();

    const response = await request(app)
      .post("/api/v1/receipts")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        supplierId,
        invoiceNo: "INV-SINTETIS-02",
        isSynthetic: true,
        items: [
          {
            medicineId,
            batchNumber: "BATCH-SINTETIS-02",
            qty: 0,
            unitCost: 700,
            expiresOn: "2027-02-31",
          },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(inventoryRepository.createGoodsReceipt).not.toHaveBeenCalled();
  });

  it("forces receipt isSynthetic to false (data hygiene) even if client sends true", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");
    const receipt = {
      supplierId,
      invoiceNo: "INV-SINTETIS-03",
      isSynthetic: true,
      items: [
        {
          medicineId,
          batchNumber: "BATCH-SINTETIS-03",
          qty: 5,
          unitCost: 700,
          expiresOn: "2099-12-31",
        },
      ],
    };

    const response = await request(app)
      .post("/api/v1/receipts")
      .set("Authorization", `Bearer ${accessToken}`)
      .send(receipt);

    expect(response.status).toBe(201);
    expect(inventoryRepository.createGoodsReceipt).toHaveBeenCalledWith(
      { ...receipt, isSynthetic: false, items: receipt.items },
      userId,
    );
  });

  it("requires a reason when changing a medicine price", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture();

    const response = await request(app)
      .patch(`/api/v1/medicines/${medicineId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ sellingPrice: 1500 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(inventoryRepository.updateMedicine).not.toHaveBeenCalled();
  });

  it("returns paginated price history to managers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("pemilik");

    const response = await request(app)
      .get(`/api/v1/medicines/${medicineId}/price-history?page=2&limit=5`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(inventoryRepository.listPriceHistory).toHaveBeenCalledWith(medicineId, 2, 5);
  });

  it("limits expiry monitoring to owners and admins", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");

    const response = await request(app)
      .get("/api/v1/expiry?withinDays=14")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(403);
    expect(inventoryRepository.listExpiringBatches).not.toHaveBeenCalled();
  });

  it("updates batch expiry with a reason for managers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");

    const response = await request(app)
      .patch(`/api/v1/batches/${batchId}/expiry`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ expiresOn: "2028-01-31", reason: "Koreksi label pabrik" });

    expect(response.status).toBe(200);
    expect(inventoryRepository.updateBatchExpiry).toHaveBeenCalledWith(
      batchId,
      { expiresOn: "2028-01-31", reason: "Koreksi label pabrik" },
      userId,
    );
  });

  it("rejects batch expiry updates without a reason", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");

    const response = await request(app)
      .patch(`/api/v1/batches/${batchId}/expiry`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ expiresOn: "2028-01-31" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(inventoryRepository.updateBatchExpiry).not.toHaveBeenCalled();
  });

  it("limits batch expiry updates to owners and admins", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");

    const response = await request(app)
      .patch(`/api/v1/batches/${batchId}/expiry`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ expiresOn: "2028-01-31", reason: "Koreksi label pabrik" });

    expect(response.status).toBe(403);
    expect(inventoryRepository.updateBatchExpiry).not.toHaveBeenCalled();
  });

  it("returns paginated stock per medicine and batch to managers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("pemilik");

    const response = await request(app)
      .get("/api/v1/inventory/stock?search=synthetic&page=2&limit=5")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(inventoryRepository.listStock).toHaveBeenCalledWith({
      search: "synthetic",
      activeOnly: false,
      page: 2,
      limit: 5,
    });
  });

  it("forwards activeOnly when listing stock", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("admin");

    const response = await request(app)
      .get("/api/v1/inventory/stock?activeOnly=true&page=1&limit=10")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(inventoryRepository.listStock).toHaveBeenCalledWith({
      activeOnly: true,
      page: 1,
      limit: 10,
    });
  });

  it("does not expose inventory stock to cashiers", async () => {
    const { accessToken, app, inventoryRepository } = await createInventoryFixture("kasir");

    const response = await request(app)
      .get("/api/v1/inventory/stock")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(403);
    expect(inventoryRepository.listStock).not.toHaveBeenCalled();
  });
});
