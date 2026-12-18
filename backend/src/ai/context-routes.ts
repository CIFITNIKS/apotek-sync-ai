import { timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler } from "express";
import Joi from "joi";
import type { Pool } from "pg";
import { ApiError } from "../errors/api-error.js";

const expiringQuerySchema = Joi.object<{ days: number; limit: number }>({
  days: Joi.number().integer().min(1).max(365).default(90),
  limit: Joi.number().integer().min(1).max(50).default(10),
}).unknown(false);

const dailySalesQuerySchema = Joi.object<{ date?: string; limit: number }>({
  date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  limit: Joi.number().integer().min(1).max(50).default(10),
}).unknown(false);

const stockStatusQuerySchema = Joi.object<{
  q?: string;
  lowOnly: boolean;
  threshold: number;
  limit: number;
}>({
  q: Joi.string().trim().min(1).max(100).optional(),
  lowOnly: Joi.boolean().default(true),
  threshold: Joi.number().integer().min(0).max(10000).default(20),
  limit: Joi.number().integer().min(1).max(50).default(10),
}).unknown(false);

function requireServiceToken(expectedToken: string): RequestHandler {
  return (request, _response, next) => {
    if (!expectedToken) {
      next(new ApiError(503, "SERVICE_TOKEN_NOT_CONFIGURED", "Token layanan internal belum diatur"));
      return;
    }

    const incoming = request.header("x-service-token") ?? "";
    const a = Buffer.from(incoming, "utf8");
    const b = Buffer.from(expectedToken, "utf8");

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      next(new ApiError(401, "INVALID_SERVICE_TOKEN", "Token layanan internal tidak valid"));
      return;
    }

    next();
  };
}

export function createAiContextRouter(pool: Pool, serviceToken: string): Router {
  const router = Router();
  const guard = requireServiceToken(serviceToken);

  router.get("/internal/ai/expiring-batches", guard, async (request, response) => {
    const { error, value } = expiringQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throw new ApiError(400, "VALIDATION_ERROR", "Parameter expiring-batches tidak valid");
    }

    const { rows } = await pool.query(
      `
      SELECT
        m.name AS medicine_name,
        m.unit,
        b.batch_number,
        b.qty_on_hand,
        b.expires_on::text AS expires_on,
        (b.expires_on - (NOW() AT TIME ZONE 'Asia/Jakarta')::date)::int AS days_until_expiry
      FROM batches b
      JOIN medicines m ON m.id = b.medicine_id
      WHERE b.qty_on_hand > 0
        AND m.is_active = true
        AND b.expires_on <= ((NOW() AT TIME ZONE 'Asia/Jakarta')::date + $1::int)
      ORDER BY b.expires_on ASC, b.qty_on_hand DESC
      LIMIT $2
      `,
      [value.days, value.limit],
    );

    response.status(200).json({
      data_source: "postgresql",
      window_days: value.days,
      total_items: rows.length,
      items: rows,
    });
  });

  router.get("/internal/ai/daily-sales", guard, async (request, response) => {
    const { error, value } = dailySalesQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throw new ApiError(400, "VALIDATION_ERROR", "Parameter daily-sales tidak valid");
    }

    const targetDate = value.date ?? null;

    const summaryResult = await pool.query(
      `
      SELECT
        (COALESCE($1::date, (NOW() AT TIME ZONE 'Asia/Jakarta')::date))::text AS sales_date,
        COUNT(DISTINCT s.id)::int AS transaction_count,
        COALESCE(SUM(s.total), 0)::float8 AS total_revenue
      FROM sales s
      WHERE s.status = 'selesai'
        AND (s.created_at AT TIME ZONE 'Asia/Jakarta')::date =
            COALESCE($1::date, (NOW() AT TIME ZONE 'Asia/Jakarta')::date)
      `,
      [targetDate],
    );

    const itemsResult = await pool.query(
      `
      SELECT
        m.name AS medicine_name,
        m.unit,
        SUM(si.qty)::int AS qty_sold,
        SUM(si.qty * si.unit_price_snapshot)::float8 AS revenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN medicines m ON m.id = si.medicine_id
      WHERE s.status = 'selesai'
        AND (s.created_at AT TIME ZONE 'Asia/Jakarta')::date =
            COALESCE($1::date, (NOW() AT TIME ZONE 'Asia/Jakarta')::date)
      GROUP BY m.id, m.name, m.unit
      ORDER BY qty_sold DESC, revenue DESC
      LIMIT $2
      `,
      [targetDate, value.limit],
    );

    const summary = summaryResult.rows[0];
    const totalUnitsSold = itemsResult.rows.reduce(
      (acc: number, row: { qty_sold: number }) => acc + Number(row.qty_sold),
      0,
    );

    response.status(200).json({
      data_source: "postgresql",
      sales_date: summary.sales_date,
      transaction_count: summary.transaction_count,
      total_revenue: summary.total_revenue,
      total_units_sold: totalUnitsSold,
      top_items: itemsResult.rows,
    });
  });

  router.get("/internal/ai/stock-status", guard, async (request, response) => {
    const { error, value } = stockStatusQuerySchema.validate(request.query, {
      abortEarly: false,
      convert: true,
    });
    if (error) {
      throw new ApiError(400, "VALIDATION_ERROR", "Parameter stock-status tidak valid");
    }

    const { rows } = await pool.query(
      `
      SELECT
        m.name AS medicine_name,
        c.name AS category_name,
        m.unit,
        m.selling_price::float8 AS selling_price,
        COALESCE(SUM(b.qty_on_hand), 0)::int AS total_stock,
        (MIN(b.expires_on) FILTER (WHERE b.qty_on_hand > 0))::text AS nearest_expiry
      FROM medicines m
      JOIN categories c ON c.id = m.category_id
      LEFT JOIN batches b ON b.medicine_id = m.id
      WHERE m.is_active = true
        AND ($1::text IS NULL OR m.name ILIKE '%' || $1 || '%')
      GROUP BY m.id, m.name, c.name, m.unit, m.selling_price
      HAVING ($2::boolean = false OR COALESCE(SUM(b.qty_on_hand), 0) <= $3::int)
      ORDER BY total_stock ASC, m.name ASC
      LIMIT $4
      `,
      [value.q ?? null, value.lowOnly, value.threshold, value.limit],
    );

    response.status(200).json({
      data_source: "postgresql",
      query: value.q ?? null,
      low_only: value.lowOnly,
      threshold: value.threshold,
      total_items: rows.length,
      items: rows,
    });
  });

return router;
}