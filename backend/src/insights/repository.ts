import type { Pool } from "pg";
import type {
  ForecastItem,
  ForecastResult,
  InsightsRepository,
  PembukuanRow,
  RestockItem,
  RestockResult,
  TopSellingItem,
  TopSellingResult,
} from "./types.js";

const forecastDisclaimer = "Proyeksi berbasis data historis, bukan kepastian.";
const leadTimeAssumption = "menunggu konfirmasi UMKM";

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function previousMonth(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, mon - 2, 1));
  return date.toISOString().slice(0, 10);
}

function restockReason(daysOfCover: number | null): string {
  if (daysOfCover == null) return "rata-rata penjualan 30 hari tidak tersedia";
  if (daysOfCover < 14) return "stok < rata-rata harian x buffer 14 hari";
  return "stok di bawah ambang restock";
}

interface TopSellingRow {
  medicine_id: string;
  medicine_name: string;
  category_name: string | null;
  qty_sold: number;
  revenue: string;
  month_revenue: string;
  generated_at: Date;
}

interface ForecastRow {
  medicine_id: string;
  medicine_name: string;
  units_sold_last_month: number | null;
  predicted_qty: number;
  lower_bound: number | null;
  upper_bound: number | null;
  confidence: string | null;
  model_version: string;
  generated_at: Date;
}

interface RestockRow {
  medicine_id: string;
  medicine_name: string;
  avg_daily_sales_30d: string;
  available_stock: number;
  days_of_cover: string | null;
  suggested_qty: number;
  is_assumption: boolean;
  generated_at: Date;
}

interface DailySalesRow {
  tanggal: string;
  medicine_id: string;
  nama_obat: string;
  terjual: number;
  sisa_stok: number;
  pemasukan: string;
}

export function createPgInsightsRepository(pool: Pool): InsightsRepository {
  return {
    async getTopSelling(month, limit): Promise<TopSellingResult> {
      const result = await pool.query<TopSellingRow>(
        `SELECT m.id::text AS medicine_id,
                m.name AS medicine_name,
                c.name AS category_name,
                r.qty_sold,
                r.revenue,
                SUM(r.revenue) OVER () AS month_revenue,
                MAX(r.generated_at) OVER () AS generated_at
         FROM analytics.medicine_sales_monthly r
         JOIN medicines m ON m.id = r.medicine_id
         LEFT JOIN categories c ON c.id = m.category_id
         WHERE r.month = $1::date
         ORDER BY r.revenue DESC, r.qty_sold DESC
         LIMIT $2`,
        [`${month}-01`, limit],
      );
      if (result.rows.length === 0) {
        return { available: false, generatedAt: null, items: [] };
      }
      const first = result.rows[0];
      const monthRevenue = Number(first.month_revenue);
      const items: TopSellingItem[] = result.rows.map((row) => {
        const revenue = Number(row.revenue);
        return {
          medicineId: row.medicine_id,
          medicineName: row.medicine_name,
          categoryName: row.category_name,
          unitsSold: row.qty_sold,
          revenue,
          shareOfRevenue: monthRevenue > 0 ? round(revenue / monthRevenue, 4) : 0,
        };
      });
      return {
        available: true,
        month,
        generatedAt: first.generated_at.toISOString(),
        items,
      };
    },

    async getForecast(month): Promise<ForecastResult> {
      const result = await pool.query<ForecastRow>(
        `SELECT f.medicine_id::text AS medicine_id,
                m.name AS medicine_name,
                prev.qty_sold AS units_sold_last_month,
                f.predicted_qty,
                f.lower_bound,
                f.upper_bound,
                f.confidence,
                f.model_version,
                f.generated_at
         FROM analytics.medicine_forecasts f
         JOIN medicines m ON m.id = f.medicine_id
         LEFT JOIN analytics.medicine_sales_monthly prev
           ON prev.medicine_id = f.medicine_id AND prev.month = $2::date
         WHERE f.target_month = $1::date
         ORDER BY f.predicted_qty DESC, m.name`,
        [`${month}-01`, previousMonth(month)],
      );
      if (result.rows.length === 0) {
        return { available: false, generatedAt: null, items: [] };
      }
      const latest = result.rows.reduce((a, b) =>
        a.generated_at.getTime() >= b.generated_at.getTime() ? a : b,
      );
      const confidences = result.rows
        .map((row) => (row.confidence == null ? null : Number(row.confidence)))
        .filter((value): value is number => value != null);
      const items: ForecastItem[] = result.rows.map((row) => ({
        medicineId: row.medicine_id,
        medicineName: row.medicine_name,
        unitsSoldLastMonth: row.units_sold_last_month ?? 0,
        predictedUnits: row.predicted_qty,
        lowerBound: row.lower_bound,
        upperBound: row.upper_bound,
      }));
      return {
        available: true,
        targetMonth: month,
        generatedAt: latest.generated_at.toISOString(),
        modelVersion: latest.model_version,
        confidence:
          confidences.length > 0
            ? round(confidences.reduce((sum, value) => sum + value, 0) / confidences.length, 2)
            : null,
        disclaimer: forecastDisclaimer,
        items,
      };
    },

    async getRestockRecommendations(): Promise<RestockResult> {
      const result = await pool.query<RestockRow>(
        `SELECT r.medicine_id::text AS medicine_id,
                m.name AS medicine_name,
                r.avg_daily_sales_30d,
                r.available_stock,
                r.days_of_cover,
                r.suggested_qty,
                r.is_assumption,
                r.generated_at
         FROM analytics.restock_recommendations r
         JOIN medicines m ON m.id = r.medicine_id
         ORDER BY r.days_of_cover ASC NULLS LAST, m.name`,
      );
      if (result.rows.length === 0) {
        return { available: false, generatedAt: null, items: [] };
      }
      const generatedAt = result.rows
        .map((row) => row.generated_at)
        .reduce((a, b) => (a.getTime() >= b.getTime() ? a : b))
        .toISOString();
      const items: RestockItem[] = result.rows.map((row) => {
        const daysOfCover = row.days_of_cover == null ? null : Number(row.days_of_cover);
        return {
          medicineId: row.medicine_id,
          medicineName: row.medicine_name,
          avgDailySales30d: Number(row.avg_daily_sales_30d),
          availableStock: row.available_stock,
          daysOfCover,
          suggestedQty: row.suggested_qty,
          isAssumption: row.is_assumption,
          reason: restockReason(daysOfCover),
        };
      });
      return {
        available: true,
        generatedAt,
        leadTimeDays: null,
        leadTimeAssumption,
        items,
      };
    },

    async getPembukuanRows(from, to): Promise<PembukuanRow[]> {
      const result = await pool.query<DailySalesRow>(
        `WITH daily AS (
           SELECT (s.created_at AT TIME ZONE 'Asia/Jakarta')::date::text AS tanggal,
                  si.medicine_id,
                  SUM(si.qty)::int AS terjual,
                  SUM(si.qty * si.unit_price_snapshot) AS pemasukan
           FROM sales s
           JOIN sale_items si ON si.sale_id = s.id
           WHERE s.status = 'selesai'
             AND (s.created_at AT TIME ZONE 'Asia/Jakarta')::date BETWEEN $1::date AND $2::date
           GROUP BY 1, 2
           HAVING SUM(si.qty) > 0
         )
         SELECT d.tanggal,
                d.medicine_id::text AS medicine_id,
                m.name AS nama_obat,
                d.terjual,
                (SELECT COALESCE(SUM(mv.qty_delta), 0)::int
                 FROM stock_movements mv
                 WHERE mv.medicine_id = d.medicine_id
                   AND (mv.created_at AT TIME ZONE 'Asia/Jakarta')::date <= d.tanggal::date
                ) AS sisa_stok,
                d.pemasukan
         FROM daily d
         JOIN medicines m ON m.id = d.medicine_id
         ORDER BY d.tanggal, m.name`,
        [from, to],
      );
      return result.rows.map((row) => ({
        tanggal: row.tanggal,
        namaObat: row.nama_obat,
        terjual: row.terjual,
        sisaStok: row.sisa_stok,
        pemasukan: Math.round(Number(row.pemasukan)),
      }));
    },
  };
}
