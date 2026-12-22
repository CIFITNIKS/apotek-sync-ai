import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import { validateCart } from "./service.js";
import {
  MAX_SALE_ITEMS,
  MAX_SALE_QTY_PER_ITEM,
  PAYMENT_METHODS,
  type PaymentMethod,
  type SaleCartItem,
  type SalesRepository,
  type StockMovementListQuery,
} from "./types.js";

interface CartInput {
  items: SaleCartItem[];
  paymentMethod: PaymentMethod;
}

interface PaginationInput {
  page: number;
  limit: number;
}

interface StockMovementQueryInput extends PaginationInput {
  batchId?: string;
  medicineId?: string;
  from?: string;
  to?: string;
}

interface SalesSummaryInput {
  from: string;
  to: string;
}

const cartSchema = Joi.object<CartInput>({
  items: Joi.array()
    .items(
      Joi.object<SaleCartItem>({
        medicineId: Joi.string().guid().required(),
        qty: Joi.number().integer().min(1).max(MAX_SALE_QTY_PER_ITEM).required(),
      }).unknown(false),
    )
    .min(1)
    .max(MAX_SALE_ITEMS)
    .required(),
  paymentMethod: Joi.string()
    .valid(...PAYMENT_METHODS)
    .default("tunai"),
}).unknown(false);

const paginationSchema = Joi.object<PaginationInput>({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
}).unknown(false);

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

const stockMovementQuerySchema = Joi.object<StockMovementQueryInput>({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  batchId: Joi.string().guid(),
  medicineId: Joi.string().guid(),
  from: Joi.string().custom((value: string, helpers) =>
    isIsoDate(value) ? value : helpers.error("string.pattern.base"),
  ),
  to: Joi.string().custom((value: string, helpers) =>
    isIsoDate(value) ? value : helpers.error("string.pattern.base"),
  ),
}).unknown(false);

const salesSummaryQuerySchema = Joi.object<SalesSummaryInput>({
  from: Joi.string()
    .custom((value: string, helpers) =>
      isIsoDate(value) ? value : helpers.error("string.pattern.base"),
    )
    .required(),
  to: Joi.string()
    .custom((value: string, helpers) =>
      isIsoDate(value) ? value : helpers.error("string.pattern.base"),
    )
    .required(),
}).unknown(false);

export function createSalesRouter(authService: AuthService, repository: SalesRepository): Router {
  const router = Router();

  router.post("/", authenticate(authService), requireRoles("kasir"), async (request, response) => {
    const { error, value } = cartSchema.validate(request.body, {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Input keranjang tidak valid",
        error.details.map((detail) => ({
          field: detail.path.join("."),
          issue: detail.message,
        })),
      );
    }
    const { error: idempotencyError, value: idempotencyKey } = Joi.string()
      .trim()
      .min(1)
      .max(128)
      .required()
      .validate(request.header("Idempotency-Key"));
    if (idempotencyError) {
      throw new ApiError(400, "VALIDATION_ERROR", "Header Idempotency-Key wajib diisi", [
        { field: "Idempotency-Key", issue: idempotencyError.details[0].message },
      ]);
    }

    const cashier = request.authUser;
    if (!cashier) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }

    const receipt = await repository.createSale({
      cashierId: cashier.id,
      idempotencyKey,
      paymentMethod: value.paymentMethod,
      items: value.items,
    });
    response.status(201).json(receipt);
  });

  router.get("/", authenticate(authService), async (request, response) => {
    const { error, value } = paginationSchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Parameter pagination tidak valid",
        error.details.map((detail) => ({
          field: detail.path.join("."),
          issue: detail.message,
        })),
      );
    }

    const user = request.authUser;
    if (!user) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }

    const result = await repository.listSales({
      ...value,
      cashierId: user.role === "kasir" ? user.id : null,
    });
    response.status(200).json(result);
  });

  router.get(
    "/summary",
    authenticate(authService),
    requireRoles("pemilik", "admin"),
    async (request, response) => {
      const { error, value } = salesSummaryQuerySchema.validate(request.query, {
        abortEarly: false,
        convert: true,
      });
      if (error) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "Parameter laporan penjualan tidak valid",
          error.details.map((detail) => ({
            field: detail.path.join("."),
            issue: detail.message,
          })),
        );
      }
      if (value.from > value.to) {
        throw new ApiError(400, "VALIDATION_ERROR", "Rentang tanggal tidak valid", [
          { field: "to", issue: "Tanggal akhir harus sama dengan atau setelah tanggal awal" },
        ]);
      }
      response.status(200).json(await repository.getSalesSummary(value));
    },
  );

  router.get(
    "/stock-movements",
    authenticate(authService),
    requireRoles("pemilik", "admin"),
    async (request, response) => {
      const { error, value } = stockMovementQuerySchema.validate(request.query, {
        abortEarly: false,
        convert: true,
      });
      if (error) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "Parameter riwayat stok tidak valid",
          error.details.map((detail) => ({
            field: detail.path.join("."),
            issue: detail.message,
          })),
        );
      }

      if (value.from && value.to && value.from > value.to) {
        throw new ApiError(400, "VALIDATION_ERROR", "Rentang tanggal tidak valid", [
          { field: "to", issue: "Tanggal akhir harus sama dengan atau setelah tanggal awal" },
        ]);
      }

      const query: StockMovementListQuery = value;
      const result = await repository.listStockMovements(query);
      response.status(200).json(result);
    },
  );

  router.get("/:id", authenticate(authService), async (request, response) => {
    const saleId = request.params.id;
    if (typeof saleId !== "string") {
      throw new ApiError(400, "VALIDATION_ERROR", "ID penjualan tidak valid");
    }

    const { error } = Joi.string().guid().validate(saleId);
    if (error) {
      throw new ApiError(400, "VALIDATION_ERROR", "ID penjualan tidak valid", [
        { field: "id", issue: error.details[0].message },
      ]);
    }

    const user = request.authUser;
    if (!user) {
      throw new ApiError(401, "UNAUTHENTICATED", "Autentikasi diperlukan");
    }

    const sale = await repository.findSaleById(saleId, user.role === "kasir" ? user.id : null);
    if (!sale) {
      throw new ApiError(404, "NOT_FOUND", "Penjualan tidak ditemukan");
    }
    response.status(200).json(sale);
  });

  router.post(
    "/validate",
    authenticate(authService),
    requireRoles("kasir"),
    async (request, response) => {
      const { error, value } = cartSchema.validate(request.body, {
        abortEarly: false,
        convert: true,
      });

      if (error) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          "Input keranjang tidak valid",
          error.details.map((detail) => ({
            field: detail.path.join("."),
            issue: detail.message,
          })),
        );
      }
      const result = await validateCart(value.items, repository);
      response.status(200).json(result);
    },
  );

  return router;
}
