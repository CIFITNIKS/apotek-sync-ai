import { createHash, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { writeAudit } from "../audit/write.js";
import { ApiError } from "../errors/api-error.js";
import { allocateFefo, assertUniqueMedicineIds } from "./service.js";
import { minorUnitsToDecimalString, minorUnitsToNumber, parseMoneyToMinorUnits } from "./money.js";
import type {
  SaleBatch,
  SaleDetail,
  SaleMedicine,
  SaleReceipt,
  SaleSummary,
  MonthlySalesSummary,
  SalesSummary,
  SalesSummaryQuery,
  SalesListQuery,
  SalesListResult,
  SalesRepository,
  StockMovement,
  StockMovementListQuery,
  StockMovementListResult,
} from "./types.js";

interface MedicineRow {
  id: string;
  name: string;
  unit: string;
  sellingPrice: string;
  isActive: boolean;
  isSynthetic: boolean;
}

type BatchRow = SaleBatch;

interface IdempotencyRow {
  requestHash: string;
  responseSnapshot: SaleReceipt | null;
}

interface SaleSummaryRow {
  id: string;
  invoiceNo: string;
  status: "selesai" | "dibatalkan";
  total: string;
  isSynthetic: boolean;
  createdAt: string;
  cashierName?: string | null;
  paymentMethod?: SaleSummary["paymentMethod"];
}

interface SalesSummaryRow {
  transactionCount: number;
  syntheticTransactionCount: number;
  unitsSold: string;
  revenue: string;
  cogs: string;
}

interface MonthlySalesSummaryRow extends SalesSummaryRow {
  month: string;
}

interface SaleDetailItemRow {
  medicineId: string;
  batchId: string;
  medicineName: string;
  unit: string;
  qty: number;
  unitPrice: string;
}

type StockMovementRow = StockMovement;

function mapSaleSummary(row: SaleSummaryRow): SaleSummary {
  return {
    id: row.id,
    invoiceNo: row.invoiceNo,
    status: row.status,
    total: minorUnitsToNumber(parseMoneyToMinorUnits(row.total)),
    isSynthetic: row.isSynthetic,
    createdAt: row.createdAt,
    cashierName: row.cashierName ?? null,
    paymentMethod: row.paymentMethod,
  };
}

function getSummaryDataSource(
  transactionCount: number,
  syntheticTransactionCount: number,
): SalesSummary["dataSource"] {
  if (transactionCount === 0) {
    return "empty";
  }
  if (syntheticTransactionCount === 0) {
    return "operational";
  }
  return syntheticTransactionCount === transactionCount ? "synthetic" : "mixed";
}

function mapMonthlySalesSummary(row: MonthlySalesSummaryRow): MonthlySalesSummary {
  const revenueMinorUnits = parseMoneyToMinorUnits(row.revenue);
  const cogsMinorUnits = parseMoneyToMinorUnits(row.cogs);
  const grossProfitMinorUnits = revenueMinorUnits - cogsMinorUnits;

  return {
    month: row.month,
    transactionCount: row.transactionCount,
    unitsSold: Number(row.unitsSold),
    revenue: minorUnitsToNumber(revenueMinorUnits),
    cogs: minorUnitsToNumber(cogsMinorUnits),
    grossProfit: minorUnitsToNumber(grossProfitMinorUnits),
    grossMargin:
      revenueMinorUnits === 0n ? null : Number(grossProfitMinorUnits) / Number(revenueMinorUnits),
  };
}

export function createPgSalesRepository(pool: Pool): SalesRepository {
  return {
    async findMedicines(ids): Promise<SaleMedicine[]> {
      const result = await pool.query<MedicineRow>(
        `SELECT
           id::text,
           name,
           unit,
           selling_price::text AS "sellingPrice",
          is_active AS "isActive"
         FROM medicines
         WHERE id = ANY($1::uuid[])`,
        [ids],
      );
      return result.rows;
    },

    async listSales({ page, limit, cashierId }: SalesListQuery): Promise<SalesListResult> {
      const offset = (page - 1) * limit;
      const [salesResult, countResult] = await Promise.all([
        pool.query<SaleSummaryRow>(
          `SELECT
             s.id::text,
             s.invoice_no AS "invoiceNo",
             s.status,
             s.total::text,
             s.is_synthetic AS "isSynthetic",
             s.created_at::text AS "createdAt",
             s.payment_method AS "paymentMethod",
             u.name AS "cashierName"
           FROM sales s
           LEFT JOIN users u ON u.id = s.cashier_id
           WHERE ($1::uuid IS NULL OR s.cashier_id = $1)
           ORDER BY s.created_at DESC, s.id DESC
           LIMIT $2 OFFSET $3`,
          [cashierId, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM sales
           WHERE ($1::uuid IS NULL OR cashier_id = $1)`,
          [cashierId],
        ),
      ]);

      return {
        items: salesResult.rows.map(mapSaleSummary),
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      };
    },

    async getSalesSummary({ from, to }: SalesSummaryQuery): Promise<SalesSummary> {
      const dateRange = [
        "s.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')",
        "s.created_at < (($2::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Jakarta')",
      ].join("\n           AND ");
      const [result, monthlyResult] = await Promise.all([
        pool.query<SalesSummaryRow>(
          `SELECT
             count(DISTINCT s.id)::int AS "transactionCount",
             count(DISTINCT s.id) FILTER (WHERE s.is_synthetic)::int AS "syntheticTransactionCount",
             COALESCE(sum(si.qty), 0)::text AS "unitsSold",
             COALESCE(sum(si.qty * si.unit_price_snapshot), 0)::text AS revenue,
             COALESCE(sum(si.qty * si.unit_cost_snapshot), 0)::text AS cogs
           FROM sales s
           JOIN sale_items si ON si.sale_id = s.id
           WHERE s.status = 'selesai'
             AND ${dateRange}`,
          [from, to],
        ),
        pool.query<MonthlySalesSummaryRow>(
          `SELECT
             to_char(
               date_trunc('month', s.created_at AT TIME ZONE 'Asia/Jakarta'),
               'YYYY-MM-DD'
             ) AS month,
             count(DISTINCT s.id)::int AS "transactionCount",
             count(DISTINCT s.id) FILTER (WHERE s.is_synthetic)::int AS "syntheticTransactionCount",
             COALESCE(sum(si.qty), 0)::text AS "unitsSold",
             COALESCE(sum(si.qty * si.unit_price_snapshot), 0)::text AS revenue,
             COALESCE(sum(si.qty * si.unit_cost_snapshot), 0)::text AS cogs
           FROM sales s
           JOIN sale_items si ON si.sale_id = s.id
           WHERE s.status = 'selesai'
             AND ${dateRange}
           GROUP BY 1
           ORDER BY 1`,
          [from, to],
        ),
      ]);
      const row = result.rows[0];
      if (!row) {
        throw new Error("Database did not return sales summary metrics");
      }

      const revenueMinorUnits = parseMoneyToMinorUnits(row.revenue);
      const cogsMinorUnits = parseMoneyToMinorUnits(row.cogs);
      const grossProfitMinorUnits = revenueMinorUnits - cogsMinorUnits;
      const revenue = minorUnitsToNumber(revenueMinorUnits);

      return {
        from,
        to,
        currency: "IDR",
        transactionCount: row.transactionCount,
        unitsSold: Number(row.unitsSold),
        dataSource: getSummaryDataSource(row.transactionCount, row.syntheticTransactionCount),
        revenue,
        cogs: minorUnitsToNumber(cogsMinorUnits),
        grossProfit: minorUnitsToNumber(grossProfitMinorUnits),
        grossMargin:
          revenueMinorUnits === 0n
            ? null
            : Number(grossProfitMinorUnits) / Number(revenueMinorUnits),
        monthlyBreakdown: monthlyResult.rows.map(mapMonthlySalesSummary),
      };
    },

    async findSaleById(id: string, cashierId: string | null): Promise<SaleDetail | null> {
      const saleResult = await pool.query<SaleSummaryRow>(
        `SELECT
           id::text,
           invoice_no AS "invoiceNo",
           status,
           total::text,
           is_synthetic AS "isSynthetic",
           created_at::text AS "createdAt",
           payment_method AS "paymentMethod"
         FROM sales
         WHERE id = $1 AND ($2::uuid IS NULL OR cashier_id = $2)`,
        [id, cashierId],
      );
      const saleRow = saleResult.rows[0];
      if (!saleRow) {
        return null;
      }

      const itemResult = await pool.query<SaleDetailItemRow>(
        `SELECT
           medicine_id::text AS "medicineId",
           batch_id::text AS "batchId",
           medicines.name AS "medicineName",
           medicines.unit AS unit,
           qty,
           unit_price_snapshot::text AS "unitPrice"
         FROM sale_items
         JOIN medicines ON medicines.id = sale_items.medicine_id
         WHERE sale_id = $1
         ORDER BY medicine_id, batch_id`,
        [id],
      );

      return {
        ...mapSaleSummary(saleRow),
        items: itemResult.rows.map((item) => {
          const unitPriceMinorUnits = parseMoneyToMinorUnits(item.unitPrice);
          const subtotalMinorUnits = unitPriceMinorUnits * BigInt(item.qty);
          return {
            medicineId: item.medicineId,
            batchId: item.batchId,
            medicineName: item.medicineName,
            unit: item.unit,
            qty: item.qty,
            unitPrice: minorUnitsToNumber(unitPriceMinorUnits),
            subtotal: minorUnitsToNumber(subtotalMinorUnits),
          };
        }),
      };
    },

    async listStockMovements({
      page,
      limit,
      batchId,
      medicineId,
      from,
      to,
    }: StockMovementListQuery): Promise<StockMovementListResult> {
      const offset = (page - 1) * limit;
      const parameters = [batchId ?? null, medicineId ?? null, from ?? null, to ?? null];
      const [movementsResult, countResult] = await Promise.all([
        pool.query<StockMovementRow>(
          `SELECT
             id::text,
             batch_id::text AS "batchId",
             medicine_id::text AS "medicineId",
             movement_type AS "movementType",
             qty_delta AS "qtyDelta",
             reason,
             ref_type AS "refType",
             ref_id::text AS "refId",
             actor_id::text AS "actorId",
             created_at::text AS "createdAt"
           FROM stock_movements
            WHERE ($1::uuid IS NULL OR batch_id = $1)
              AND ($2::uuid IS NULL OR medicine_id = $2)
              AND ($3::date IS NULL OR created_at >= ($3::date::timestamp AT TIME ZONE 'Asia/Jakarta'))
              AND (
                $4::date IS NULL
                OR created_at < (($4::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Jakarta')
              )
            ORDER BY created_at DESC, id DESC
           LIMIT $5 OFFSET $6`,
          [...parameters, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM stock_movements
            WHERE ($1::uuid IS NULL OR batch_id = $1)
              AND ($2::uuid IS NULL OR medicine_id = $2)
              AND ($3::date IS NULL OR created_at >= ($3::date::timestamp AT TIME ZONE 'Asia/Jakarta'))
              AND (
                $4::date IS NULL
                OR created_at < (($4::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Jakarta')
              )`,
          parameters,
        ),
      ]);

      return {
        items: movementsResult.rows,
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      };
    },

    async createSale({
      cashierId,
      idempotencyKey,
      items,
      paymentMethod = "tunai",
    }): Promise<SaleReceipt> {
      assertUniqueMedicineIds(items);
      const requestHash = createHash("sha256")
        .update(JSON.stringify({ items, paymentMethod }))
        .digest("hex");
      const client = await pool.connect();
      let transactionStarted = false;

      try {
        await client.query("BEGIN");
        transactionStarted = true;

        await client.query(
          `INSERT INTO idempotency_keys (key, user_id, request_hash)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, key) DO NOTHING`,
          [idempotencyKey, cashierId, requestHash],
        );

        const idempotencyResult = await client.query<IdempotencyRow>(
          `SELECT
             request_hash AS "requestHash",
             response_snapshot AS "responseSnapshot"
           FROM idempotency_keys
           WHERE user_id = $1 AND key = $2
           FOR UPDATE`,
          [cashierId, idempotencyKey],
        );
        const idempotency = idempotencyResult.rows[0];
        if (!idempotency) {
          throw new Error("Idempotency record was not available after insert");
        }

        if (idempotency.requestHash !== requestHash) {
          throw new ApiError(409, "CONFLICT", "Idempotency-Key sudah digunakan untuk request lain");
        }

        if (idempotency.responseSnapshot) {
          await client.query("COMMIT");
          transactionStarted = false;
          return idempotency.responseSnapshot;
        }

        const medicineIds = items.map(({ medicineId }) => medicineId);

        const medicineResult = await client.query<MedicineRow>(
          `SELECT
             id::text,
             name,
             unit,
             selling_price::text AS "sellingPrice",
             is_active AS "isActive",
             is_synthetic AS "isSynthetic"
           FROM medicines
           WHERE id = ANY($1::uuid[])
           ORDER BY id
           FOR SHARE`,
          [medicineIds],
        );
        const medicines = new Map(medicineResult.rows.map((medicine) => [medicine.id, medicine]));
        if (
          medicineResult.rows.length !== medicineIds.length ||
          medicineResult.rows.some((medicine) => !medicine.isActive)
        ) {
          throw new ApiError(400, "VALIDATION_ERROR", "Satu atau beberapa item tidak valid");
        }

        const currentDateResult = await client.query<{ today: string }>(
          "SELECT CURRENT_DATE::text AS today",
        );
        const today = currentDateResult.rows[0]?.today;
        if (!today) {
          throw new Error("Database did not return the current date");
        }

        const batchResult = await client.query<BatchRow>(
          `SELECT
             id::text,
             medicine_id::text AS "medicineId",
             qty_on_hand AS "qtyOnHand",
             unit_cost::text AS "unitCost",
             expires_on::text AS "expiresOn",
             is_synthetic AS "isSynthetic"
           FROM batches
           WHERE medicine_id = ANY($1::uuid[]) AND qty_on_hand > 0
           ORDER BY medicine_id, expires_on, id
           FOR UPDATE`,
          [medicineIds],
        );

        const allocations = items.flatMap((item) =>
          allocateFefo(item.qty, batchResult.rows, today, item.medicineId),
        );

        const saleId = randomUUID();
        const invoiceNo = saleId;
        let totalMinorUnits = 0n;
        const receiptItems = items.map((item) => {
          const medicine = medicines.get(item.medicineId);
          if (!medicine) {
            throw new Error("Validated medicine is missing from the repository result");
          }

          const unitPriceMinorUnits = parseMoneyToMinorUnits(medicine.sellingPrice);
          const subtotalMinorUnits = unitPriceMinorUnits * BigInt(item.qty);
          totalMinorUnits += subtotalMinorUnits;

          return {
            medicineId: item.medicineId,
            medicineName: medicine.name,
            unit: medicine.unit,
            qty: item.qty,
            unitPrice: minorUnitsToNumber(unitPriceMinorUnits),
            subtotal: minorUnitsToNumber(subtotalMinorUnits),
          };
        });
        const total = minorUnitsToNumber(totalMinorUnits);
        const isSynthetic =
          medicineResult.rows.some((medicine) => medicine.isSynthetic) ||
          allocations.some(
            (allocation) =>
              batchResult.rows.find((batch) => batch.id === allocation.batchId)?.isSynthetic,
          );

        const saleResult = await client.query<{ createdAt: string }>(
          `INSERT INTO sales (
             id, invoice_no, cashier_id, status, total, idempotency_key, is_synthetic, payment_method
           )
             VALUES ($1, $2, $3, 'selesai', $4, $5, $6, $7)
             RETURNING created_at::text AS "createdAt"`,
          [
            saleId,
            invoiceNo,
            cashierId,
            minorUnitsToDecimalString(totalMinorUnits),
            idempotencyKey,
            isSynthetic,
            paymentMethod,
          ],
        );
        const createdAt = saleResult.rows[0]?.createdAt;
        if (!createdAt) {
          throw new Error("Database did not return the sale creation time");
        }

        for (const allocation of allocations) {
          const medicine = medicines.get(allocation.medicineId);
          if (!medicine) {
            throw new Error("Allocated medicine is missing from the repository result");
          }

          const unitPriceMinorUnits = parseMoneyToMinorUnits(medicine.sellingPrice);
          const updatedBatch = await client.query(
            `UPDATE batches
             SET qty_on_hand = qty_on_hand - $1
             WHERE id = $2 AND qty_on_hand >= $1`,
            [allocation.qty, allocation.batchId],
          );
          if (updatedBatch.rowCount !== 1) {
            throw new ApiError(409, "CONFLICT", "Stok berubah; silakan ulangi transaksi");
          }

          await client.query(
            `INSERT INTO sale_items (
               sale_id, medicine_id, batch_id, qty, unit_price_snapshot, unit_cost_snapshot
             )
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              saleId,
              allocation.medicineId,
              allocation.batchId,
              allocation.qty,
              minorUnitsToDecimalString(unitPriceMinorUnits),
              allocation.unitCost,
            ],
          );
          await client.query(
            `INSERT INTO stock_movements (
               batch_id, medicine_id, movement_type, qty_delta, ref_type, ref_id, actor_id
             )
             VALUES ($1, $2, 'penjualan', $3, 'sale', $4, $5)`,
            [allocation.batchId, allocation.medicineId, -allocation.qty, saleId, cashierId],
          );
        }

        const receipt: SaleReceipt = {
          id: saleId,
          invoiceNo,
          createdAt,
          status: "selesai",
          total,
          isSynthetic,
          paymentMethod,
          items: receiptItems,
        };
        await client.query(
          `UPDATE idempotency_keys
           SET response_snapshot = $3
           WHERE user_id = $1 AND key = $2`,
          [cashierId, idempotencyKey, JSON.stringify(receipt)],
        );

        await writeAudit(client, {
          actorId: cashierId,
          action: "SALE_CREATED",
          entityType: "sale",
          entityId: saleId,
          metadata: { invoiceNo, total, itemCount: receiptItems.length, paymentMethod },
        });
        await client.query("COMMIT");
        transactionStarted = false;
        return receipt;
      } catch (error) {
        if (transactionStarted) {
          await client.query("ROLLBACK");
        }
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
