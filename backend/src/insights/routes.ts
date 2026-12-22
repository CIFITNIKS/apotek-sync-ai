import { Router } from "express";
import Joi from "joi";
import { authenticate, requireRoles } from "../auth/middleware.js";
import type { AuthService } from "../auth/service.js";
import { ApiError } from "../errors/api-error.js";
import type { Pool } from "pg";
import { writeAudit } from "../audit/write.js";
import type { InsightsRepository, PembukuanRow } from "./types.js";

const monthSchema = Joi.string()
  .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
  .required();

const topSellingQuerySchema = Joi.object<{ month: string; limit: number }>({
  month: monthSchema,
  limit: Joi.number().integer().min(1).max(100).default(10),
}).unknown(false);

const forecastQuerySchema = Joi.object<{ month: string }>({
  month: monthSchema,
}).unknown(false);

const exportQuerySchema = Joi.object<{ from: string; to: string }>({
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
})
  .custom((value: { from: string; to: string }, helpers) => {
    if (value.from > value.to) {
      return helpers.error("date.order");
    }
    return value;
  })
  .unknown(false);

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

function csvEscape(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(neutralized) ? `"${neutralized.replace(/"/g, '""')}"` : neutralized;
}

export function buildPembukuanCsv(rows: PembukuanRow[]): string {
  const lines = ["tanggal,nama_obat,terjual,sisa_stok,pemasukan"];
  for (const row of rows) {
    lines.push(
      [
        row.tanggal,
        csvEscape(row.namaObat),
        String(row.terjual),
        String(row.sisaStok),
        String(row.pemasukan),
      ].join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function createInsightsRouter(
  authService: AuthService,
  repository: InsightsRepository,
  pool?: Pool,
): Router {
  const router = Router();
  const authenticated = authenticate(authService);
  const managers = requireRoles("pemilik", "admin");

  router.get("/insights/top-selling", authenticated, managers, async (request, response) => {
    const { error, value } = topSellingQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter top-selling tidak valid");
    }
    response.status(200).json(await repository.getTopSelling(value.month, value.limit));
  });

  router.get("/insights/forecast", authenticated, managers, async (request, response) => {
    const { error, value } = forecastQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter forecast tidak valid");
    }
    response.status(200).json(await repository.getForecast(value.month));
  });

  router.get(
    "/insights/restock-recommendations",
    authenticated,
    managers,
    async (_request, response) => {
      response.status(200).json(await repository.getRestockRecommendations());
    },
  );

  router.get("/export/pembukuan", authenticated, managers, async (request, response) => {
    const { error, value } = exportQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter export pembukuan tidak valid");
    }
    const rows = await repository.getPembukuanRows(value.from, value.to);
    if (pool) {
      await writeAudit(pool, {
        actorId: request.authUser?.id ?? null,
        action: "REPORT_EXPORTED",
        entityType: "report",
        reason: `pembukuan json ${value.from}..${value.to}`,
        metadata: { from: value.from, to: value.to, format: "json", rowCount: rows.length },
      });
    }
    response.status(200).json({ from: value.from, to: value.to, items: rows });
  });

  router.get("/export/pembukuan.csv", authenticated, managers, async (request, response) => {
    const { error, value } = exportQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throwValidation(error, "Parameter export pembukuan tidak valid");
    }
    const rows = await repository.getPembukuanRows(value.from, value.to);
    if (pool) {
      await writeAudit(pool, {
        actorId: request.authUser?.id ?? null,
        action: "REPORT_EXPORTED",
        entityType: "report",
        reason: `pembukuan csv ${value.from}..${value.to}`,
        metadata: { from: value.from, to: value.to, format: "csv", rowCount: rows.length },
      });
    }
    response.status(200);
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="pembukuan-${value.from}_${value.to}.csv"`,
    );
    response.send(buildPembukuanCsv(rows));
  });

  return router;
}
