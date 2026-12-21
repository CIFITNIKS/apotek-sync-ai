import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import type {
  CreateGoodsReceiptInput,
  CreateMedicineInput,
  InventoryRepository,
  UpdateMedicineInput,
} from "./types.js";

const moneySchema = Joi.number().min(0).max(999999999999.99).precision(2);
const uuidSchema = Joi.string().guid();

interface MedicineListInput {
  search?: string;
  activeOnly: boolean;
  page: number;
  limit: number;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function throwValidation(error: Joi.ValidationError, message: string): never {
  throw new ApiError(
    400,
    "VALIDATION_ERROR",
    message,
    error.details.map((detail) => ({
      field: detail.path.join("."),
      issue: detail.message,
    })),
  );
}

const paginationSchema = Joi.object<MedicineListInput>({
  search: Joi.string().trim().min(1).max(100),
  activeOnly: Joi.boolean().default(false),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
}).unknown(false);

const categorySchema = Joi.object<{ name: string }>({
  name: Joi.string().trim().min(1).max(100).required(),
}).unknown(false);

const updateCategorySchema = Joi.object<{ name: string }>({
  name: Joi.string().trim().min(1).max(100).required(),
}).unknown(false);

const supplierSchema = Joi.object<{ name: string; isSynthetic: boolean }>({
  name: Joi.string().trim().min(1).max(160).required(),
  isSynthetic: Joi.boolean().default(false),
}).unknown(false);

const updateSupplierSchema = Joi.object<{ name?: string; isActive?: boolean }>({
  name: Joi.string().trim().min(1).max(160),
  isActive: Joi.boolean(),
})
  .min(1)
  .unknown(false);

const createMedicineSchema = Joi.object<CreateMedicineInput>({
  categoryId: uuidSchema.required(),
  name: Joi.string().trim().min(1).max(200).required(),
  unit: Joi.string().trim().min(1).max(40).required(),
  sellingPrice: moneySchema.required(),
  isSynthetic: Joi.boolean().default(false),
}).unknown(false);

const updateMedicineSchema = Joi.object<UpdateMedicineInput>({
  categoryId: uuidSchema,
  name: Joi.string().trim().min(1).max(200),
  unit: Joi.string().trim().min(1).max(40),
  sellingPrice: moneySchema,
  isActive: Joi.boolean(),
  reason: Joi.string().trim().min(1).max(500),
})
  .min(1)
  .unknown(false);

const goodsReceiptSchema = Joi.object<CreateGoodsReceiptInput>({
  supplierId: uuidSchema.required(),
  invoiceNo: Joi.string().trim().min(1).max(128).required(),
  isSynthetic: Joi.boolean().default(false),
  items: Joi.array()
    .items(
      Joi.object({
        medicineId: uuidSchema.required(),
        batchNumber: Joi.string().trim().min(1).max(128).required(),
        qty: Joi.number().integer().min(1).max(1000000).required(),
        unitCost: moneySchema.required(),
        expiresOn: Joi.string()
          .custom((value: string, helpers) => {
            if (!isIsoDate(value)) return helpers.error("string.pattern.base");
            const today = new Date().toISOString().slice(0, 10);
            if (value < today) return helpers.error("date.min");
            return value;
          })
          .messages({ "date.min": "Tanggal kedaluwarsa tidak boleh sudah lewat" })
          .required(),
      }).unknown(false),
    )
    .min(1)
    .max(100)
    .required(),
}).unknown(false);

const stockAdjustmentSchema = Joi.object<{ batchId: string; qtyPhysical: number; reason: string }>({
  batchId: uuidSchema.required(),
  qtyPhysical: Joi.number().integer().min(0).max(1000000).required(),
  reason: Joi.string().trim().min(3).max(500).required(),
}).unknown(false);

const batchExpiryUpdateSchema = Joi.object<{ expiresOn: string; reason: string }>({
  expiresOn: Joi.string().custom((value: string, helpers) => {
    if (!isIsoDate(value)) return helpers.error("string.pattern.base");
    return value;
  }).required(),
  reason: Joi.string().trim().min(3).max(500).required(),
}).unknown(false);

const expiryQuerySchema = Joi.object<{ withinDays: number }>({
  withinDays: Joi.number().integer().min(0).max(365).default(30),
}).unknown(false);

export function createInventoryRouter(
  authService: AuthService,
  repository: InventoryRepository,
): Router {
  const router = Router();
  const authenticated = authenticate(authService);
  const managers = requireRoles("pemilik", "admin");

  router.get("/categories", authenticated, async (_request, response) => {
    response.status(200).json({ items: await repository.listCategories() });
  });

  router.post("/categories", authenticated, managers, async (request, response) => {
    const { error, value } = categorySchema.validate(request.body, { abortEarly: false });
    if (error) {
      throwValidation(error, "Input kategori tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    response.status(201).json(await repository.createCategory(value.name, actor.id));
  });

  router.patch("/categories/:id", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID kategori tidak valid");
    }
    const { error, value } = updateCategorySchema.validate(request.body, { abortEarly: false });
    if (error) {
      throwValidation(error, "Input perubahan kategori tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    const category = await repository.updateCategory(id, value.name, actor.id);
    if (!category) {
      throw new ApiError(404, "NOT_FOUND", "Kategori tidak ditemukan");
    }
    response.status(200).json(category);
  });

  router.get("/suppliers", authenticated, managers, async (_request, response) => {
    response.status(200).json({ items: await repository.listSuppliers() });
  });

  router.post("/suppliers", authenticated, managers, async (request, response) => {
    const { error, value } = supplierSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input pemasok tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    // force isSynthetic false (data hygiene)
    response.status(201).json(await repository.createSupplier(value.name, false, actor.id));
  });

  router.patch("/suppliers/:id", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID pemasok tidak valid");
    }
    const { error, value } = updateSupplierSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input perubahan pemasok tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    const supplier = await repository.updateSupplier(id, value, actor.id);
    if (!supplier) {
      throw new ApiError(404, "NOT_FOUND", "Pemasok tidak ditemukan");
    }
    response.status(200).json(supplier);
  });

  router.get("/medicines", authenticated, async (request, response) => {
    const { error, value } = paginationSchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter pencarian obat tidak valid");
    }
    response.status(200).json(await repository.listMedicines(value));
  });

  router.get("/inventory/stock", authenticated, managers, async (request, response) => {
    const { error, value } = paginationSchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter stok inventori tidak valid");
    }
    response.status(200).json(await repository.listStock(value));
  });

  router.post("/medicines", authenticated, managers, async (request, response) => {
    const { error, value } = createMedicineSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input obat tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    response.status(201).json(await repository.createMedicine({ ...value, isSynthetic: false }, actor.id));
  });

  router.patch("/medicines/:id", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID obat tidak valid");
    }
    const { error, value } = updateMedicineSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input perubahan obat tidak valid");
    }
    if (value.sellingPrice !== undefined && !value.reason) {
      throw new ApiError(400, "VALIDATION_ERROR", "Alasan wajib diisi saat mengubah harga", [
        { field: "reason", issue: "Alasan perubahan harga wajib diisi" },
      ]);
    }

    const actor = request.authUser;
    if (!actor) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }
    const medicine = await repository.updateMedicine(id, value, actor.id);
    if (!medicine) {
      throw new ApiError(404, "NOT_FOUND", "Obat tidak ditemukan");
    }
    response.status(200).json(medicine);
  });

  router.get("/medicines/:id/price-history", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID obat tidak valid");
    }
    const { error, value } = paginationSchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter riwayat harga tidak valid");
    }
    const history = await repository.listPriceHistory(id, value.page, value.limit);
    if (!history) {
      throw new ApiError(404, "NOT_FOUND", "Obat tidak ditemukan");
    }
    response.status(200).json(history);
  });

  router.post("/receipts", authenticated, managers, async (request, response) => {
    const { error, value } = goodsReceiptSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input penerimaan barang tidak valid");
    }
    const actor = request.authUser;
    if (!actor) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }
    const receipt = await repository.createGoodsReceipt({ ...value, isSynthetic: false }, actor.id);
    response.status(201).json(receipt);
  });

  router.get("/receipts", authenticated, managers, async (request, response) => {
    const { error, value } = paginationSchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter riwayat penerimaan tidak valid");
    }
    response.status(200).json(await repository.listReceipts({ page: value.page, limit: value.limit }));
  });

  router.get("/receipts/:id", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID penerimaan tidak valid");
    }
    const receipt = await repository.findReceiptById(id);
    if (!receipt) throw new ApiError(404, "NOT_FOUND", "Penerimaan tidak ditemukan");
    response.status(200).json(receipt);
  });


  router.get("/stock-movements", authenticated, managers, async (request, response) => {
    const { error, value } = paginationSchema.validate(request.query, { abortEarly:false, convert:true });
    if (error) throwValidation(error, "Parameter riwayat stok tidak valid");
    response.status(200).json(await repository.listStockMovements({ page: value.page, limit: value.limit }));
  });
  router.post("/stock-adjustments", authenticated, managers, async (request, response) => {
    const { error, value } = stockAdjustmentSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input penyesuaian stok tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    const result = await repository.createStockAdjustment(value, actor.id);
    response.status(201).json(result);
  });

  router.patch("/batches/:id/expiry", authenticated, managers, async (request, response) => {
    const id = request.params.id;
    if (typeof id !== "string" || uuidSchema.validate(id).error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID batch tidak valid");
    }
    const { error, value } = batchExpiryUpdateSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Input pembaruan kedaluwarsa tidak valid");
    }
    const actor = request.authUser;
    if (!actor) throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    response.status(200).json(await repository.updateBatchExpiry(id, value, actor.id));
  });

  router.get("/expiry", authenticated, managers, async (request, response) => {
    const { error, value } = expiryQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter pemantauan kedaluwarsa tidak valid");
    }
    response.status(200).json({
      items: await repository.listExpiringBatches(value.withinDays),
      withinDays: value.withinDays,
    });
  });

  return router;
}
