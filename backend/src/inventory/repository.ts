import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { ApiError } from "../errors/api-error.js";
import { minorUnitsToNumber, parseMoneyToMinorUnits } from "../sales/money.js";
import type {
  Category,
  CreateGoodsReceiptInput,
  CreateMedicineInput,
  ExpiringBatch,
  GoodsReceiptResult,
  InventoryRepository,
  Medicine,
  MedicineListQuery,
  MedicineListResult,
  MedicineStock,
  PriceHistoryResult,
  Supplier,
  StockListResult,
  UpdateMedicineInput,
  UpdateSupplierInput,
} from "./types.js";

interface MedicineRow {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  unit: string;
  sellingPrice: string;
  isActive: boolean;
  isSynthetic: boolean;
}

interface ReceiptMedicineRow {
  id: string;
  isActive: boolean;
  isSynthetic: boolean;
}

interface PriceHistoryRow {
  id: string;
  oldPrice: string | null;
  newPrice: string;
  reason: string | null;
  actorId: string;
  createdAt: string;
}

type MedicineStockRow = MedicineStock;

function mapMedicine(row: MedicineRow): Medicine {
  return {
    ...row,
    sellingPrice: minorUnitsToNumber(parseMoneyToMinorUnits(row.sellingPrice)),
  };
}

function moneyToDecimal(value: number): string {
  const minorUnits = Math.round(value * 100);
  if (!Number.isSafeInteger(minorUnits)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Nilai harga terlalu besar");
  }
  return (minorUnits / 100).toFixed(2);
}

async function rollback(client: PoolClient): Promise<void> {
  await client.query("ROLLBACK");
}

export function createPgInventoryRepository(pool: Pool): InventoryRepository {
  return {
    async listCategories(): Promise<Category[]> {
      const result = await pool.query<Category>(
        `SELECT id::text, name
         FROM categories
         ORDER BY name`,
      );
      return result.rows;
    },

    async createCategory(name): Promise<Category> {
      try {
        const result = await pool.query<Category>(
          `INSERT INTO categories (name)
           VALUES ($1)
           RETURNING id::text, name`,
          [name],
        );
        return result.rows[0];
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Kategori dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async updateCategory(id, name): Promise<Category | null> {
      try {
        const result = await pool.query<Category>(
          `UPDATE categories
           SET name = $2
           WHERE id = $1
           RETURNING id::text, name`,
          [id, name],
        );
        return result.rows[0] ?? null;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Kategori dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async listSuppliers(): Promise<Supplier[]> {
      const result = await pool.query<Supplier>(
        `SELECT id::text, name, is_active AS "isActive"
         FROM suppliers
         WHERE is_active = true
         ORDER BY name`,
      );
      return result.rows;
    },

    async createSupplier(name, isSynthetic): Promise<Supplier> {
      try {
        const result = await pool.query<Supplier>(
          `INSERT INTO suppliers (name, is_synthetic)
           VALUES ($1, $2)
           RETURNING id::text, name, is_active AS "isActive"`,
          [name, isSynthetic],
        );
        return result.rows[0];
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Pemasok dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async updateSupplier(id, input: UpdateSupplierInput): Promise<Supplier | null> {
      try {
        const result = await pool.query<Supplier>(
          `UPDATE suppliers
           SET name = COALESCE($2, name),
               is_active = COALESCE($3, is_active),
               updated_at = now()
           WHERE id = $1
           RETURNING id::text, name, is_active AS "isActive"`,
          [id, input.name ?? null, input.isActive ?? null],
        );
        return result.rows[0] ?? null;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Pemasok dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async listMedicines({ search, page, limit }: MedicineListQuery): Promise<MedicineListResult> {
      const offset = (page - 1) * limit;
      const searchTerm = search ? `%${search}%` : null;
      const [medicinesResult, countResult] = await Promise.all([
        pool.query<MedicineRow>(
          `SELECT
             m.id::text,
             m.category_id::text AS "categoryId",
             c.name AS "categoryName",
             m.name,
             m.unit,
             m.selling_price::text AS "sellingPrice",
             m.is_active AS "isActive",
             m.is_synthetic AS "isSynthetic"
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           WHERE ($1::text IS NULL OR m.name ILIKE $1 OR c.name ILIKE $1)
           ORDER BY m.name, m.id
           LIMIT $2 OFFSET $3`,
          [searchTerm, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           WHERE ($1::text IS NULL OR m.name ILIKE $1 OR c.name ILIKE $1)`,
          [searchTerm],
        ),
      ]);

      return {
        items: medicinesResult.rows.map(mapMedicine),
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      };
    },

    async listStock({ search, page, limit }: MedicineListQuery): Promise<StockListResult> {
      const offset = (page - 1) * limit;
      const searchTerm = search ? `%${search}%` : null;
      const [stockResult, countResult] = await Promise.all([
        pool.query<MedicineStockRow>(
          `WITH filtered_medicines AS (
             SELECT
               m.id,
               m.category_id,
               c.name AS category_name,
               m.name,
               m.unit,
               m.is_active,
               m.is_synthetic
             FROM medicines m
             JOIN categories c ON c.id = m.category_id
             WHERE ($1::text IS NULL OR m.name ILIKE $1 OR c.name ILIKE $1)
             ORDER BY m.name, m.id
             LIMIT $2 OFFSET $3
           )
           SELECT
             m.id::text AS "medicineId",
             m.category_id::text AS "categoryId",
             m.category_name AS "categoryName",
             m.name AS "medicineName",
             m.unit,
             m.is_active AS "isActive",
             m.is_synthetic AS "isSynthetic",
             COALESCE(SUM(b.qty_on_hand), 0)::int AS "stockTotal",
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', b.id::text,
                   'batchNumber', b.batch_number,
                   'qtyOnHand', b.qty_on_hand,
                   'expiresOn', b.expires_on::text,
                   'isExpired', b.expires_on < CURRENT_DATE,
                   'isSynthetic', b.is_synthetic
                 )
                 ORDER BY b.expires_on, b.id
               ) FILTER (WHERE b.id IS NOT NULL AND b.qty_on_hand > 0),
               '[]'::json
             ) AS batches
           FROM filtered_medicines m
           LEFT JOIN batches b ON b.medicine_id = m.id
           GROUP BY
             m.id, m.category_id, m.category_name, m.name, m.unit, m.is_active, m.is_synthetic
           ORDER BY m.name, m.id`,
          [searchTerm, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           WHERE ($1::text IS NULL OR m.name ILIKE $1 OR c.name ILIKE $1)`,
          [searchTerm],
        ),
      ]);

      return {
        items: stockResult.rows,
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      };
    },

    async createMedicine(input: CreateMedicineInput): Promise<Medicine> {
      try {
        const result = await pool.query<MedicineRow>(
          `INSERT INTO medicines (category_id, name, unit, selling_price, is_synthetic)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING
             id::text,
             category_id::text AS "categoryId",
             (SELECT name FROM categories WHERE id = category_id) AS "categoryName",
             name,
             unit,
             selling_price::text AS "sellingPrice",
             is_active AS "isActive",
             is_synthetic AS "isSynthetic"`,
          [
            input.categoryId,
            input.name,
            input.unit,
            moneyToDecimal(input.sellingPrice),
            input.isSynthetic,
          ],
        );
        return mapMedicine(result.rows[0]);
      } catch (error) {
        if (isForeignKeyViolation(error)) {
          throw new ApiError(400, "VALIDATION_ERROR", "Kategori tidak ditemukan");
        }
        throw error;
      }
    },

    async updateMedicine(
      id: string,
      input: UpdateMedicineInput,
      actorId: string,
    ): Promise<Medicine | null> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const previousResult = await client.query<MedicineRow>(
          `SELECT
             m.id::text,
             m.category_id::text AS "categoryId",
             c.name AS "categoryName",
             m.name,
             m.unit,
             m.selling_price::text AS "sellingPrice",
             m.is_active AS "isActive",
             m.is_synthetic AS "isSynthetic"
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           WHERE m.id = $1
           FOR UPDATE OF m`,
          [id],
        );
        const previous = previousResult.rows[0];
        if (!previous) {
          await rollback(client);
          return null;
        }

        const nextPrice =
          input.sellingPrice === undefined
            ? previous.sellingPrice
            : moneyToDecimal(input.sellingPrice);
        const result = await client.query<MedicineRow>(
          `UPDATE medicines
           SET category_id = COALESCE($2, category_id),
               name = COALESCE($3, name),
               unit = COALESCE($4, unit),
               selling_price = $5,
               is_active = COALESCE($6, is_active),
               updated_at = now()
           WHERE id = $1
           RETURNING
             id::text,
             category_id::text AS "categoryId",
             (SELECT name FROM categories WHERE id = category_id) AS "categoryName",
             name,
             unit,
             selling_price::text AS "sellingPrice",
             is_active AS "isActive",
             is_synthetic AS "isSynthetic"`,
          [
            id,
            input.categoryId ?? null,
            input.name ?? null,
            input.unit ?? null,
            nextPrice,
            input.isActive ?? null,
          ],
        );

        if (input.sellingPrice !== undefined && nextPrice !== previous.sellingPrice) {
          await client.query(
            `INSERT INTO price_history (medicine_id, old_price, new_price, reason, actor_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, previous.sellingPrice, nextPrice, input.reason, actorId],
          );
        }

        await client.query("COMMIT");
        return mapMedicine(result.rows[0]);
      } catch (error) {
        await rollback(client);
        if (isForeignKeyViolation(error)) {
          throw new ApiError(400, "VALIDATION_ERROR", "Kategori tidak ditemukan");
        }
        throw error;
      } finally {
        client.release();
      }
    },

    async listPriceHistory(
      medicineId: string,
      page: number,
      limit: number,
    ): Promise<PriceHistoryResult | null> {
      const offset = (page - 1) * limit;
      const medicineResult = await pool.query("SELECT 1 FROM medicines WHERE id = $1", [
        medicineId,
      ]);
      if (medicineResult.rowCount !== 1) {
        return null;
      }

      const [historyResult, countResult] = await Promise.all([
        pool.query<PriceHistoryRow>(
          `SELECT
             id::text,
             old_price::text AS "oldPrice",
             new_price::text AS "newPrice",
             reason,
             actor_id::text AS "actorId",
             created_at::text AS "createdAt"
           FROM price_history
           WHERE medicine_id = $1
           ORDER BY created_at DESC, id DESC
           LIMIT $2 OFFSET $3`,
          [medicineId, limit, offset],
        ),
        pool.query<{ total: number }>(
          "SELECT count(*)::int AS total FROM price_history WHERE medicine_id = $1",
          [medicineId],
        ),
      ]);
      return {
        items: historyResult.rows.map((row) => ({
          ...row,
          oldPrice:
            row.oldPrice === null ? null : minorUnitsToNumber(parseMoneyToMinorUnits(row.oldPrice)),
          newPrice: minorUnitsToNumber(parseMoneyToMinorUnits(row.newPrice)),
        })),
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      };
    },

    async createGoodsReceipt(
      input: CreateGoodsReceiptInput,
      actorId: string,
    ): Promise<GoodsReceiptResult> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const supplierResult = await client.query<{ isSynthetic: boolean }>(
          `SELECT is_synthetic AS "isSynthetic"
           FROM suppliers
           WHERE id = $1 AND is_active = true
           FOR SHARE`,
          [input.supplierId],
        );
        const supplier = supplierResult.rows[0];
        if (!supplier) {
          throw new ApiError(400, "VALIDATION_ERROR", "Pemasok tidak ditemukan atau tidak aktif");
        }

        const medicineIds = [...new Set(input.items.map(({ medicineId }) => medicineId))];
        const medicineResult = await client.query<ReceiptMedicineRow>(
          `SELECT id::text, is_active AS "isActive", is_synthetic AS "isSynthetic"
           FROM medicines
           WHERE id = ANY($1::uuid[])
           ORDER BY id
           FOR SHARE`,
          [medicineIds],
        );
        if (
          medicineResult.rows.length !== medicineIds.length ||
          medicineResult.rows.some((medicine) => !medicine.isActive)
        ) {
          throw new ApiError(400, "VALIDATION_ERROR", "Satu atau beberapa obat tidak valid");
        }
        const medicines = new Map(medicineResult.rows.map((medicine) => [medicine.id, medicine]));

        const receiptId = randomUUID();
        const receiptIsSynthetic =
          input.isSynthetic ||
          supplier.isSynthetic ||
          medicineResult.rows.some((medicine) => medicine.isSynthetic);
        const receiptResult = await client.query<{ id: string; invoiceNo: string }>(
          `INSERT INTO goods_receipts (id, supplier_id, invoice_no, received_by, is_synthetic)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id::text, invoice_no AS "invoiceNo"`,
          [receiptId, input.supplierId, input.invoiceNo, actorId, receiptIsSynthetic],
        );
        const resultItems: GoodsReceiptResult["items"] = [];

        for (const item of input.items) {
          const medicine = medicines.get(item.medicineId);
          if (!medicine) {
            throw new Error("Validated medicine is missing from the repository result");
          }
          const batchId = randomUUID();
          const unitCost = moneyToDecimal(item.unitCost);
          const isSynthetic = input.isSynthetic || supplier.isSynthetic || medicine.isSynthetic;
          await client.query(
            `INSERT INTO batches (
               id, medicine_id, batch_number, qty_on_hand, unit_cost, expires_on, is_synthetic
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              batchId,
              item.medicineId,
              item.batchNumber,
              item.qty,
              unitCost,
              item.expiresOn,
              isSynthetic,
            ],
          );
          await client.query(
            `INSERT INTO goods_receipt_items (receipt_id, medicine_id, batch_id, qty, unit_cost)
             VALUES ($1, $2, $3, $4, $5)`,
            [receiptId, item.medicineId, batchId, item.qty, unitCost],
          );
          await client.query(
            `INSERT INTO stock_movements (
               batch_id, medicine_id, movement_type, qty_delta, ref_type, ref_id, actor_id
             )
             VALUES ($1, $2, 'penerimaan', $3, 'goods_receipt', $4, $5)`,
            [batchId, item.medicineId, item.qty, receiptId, actorId],
          );
          resultItems.push({
            medicineId: item.medicineId,
            batchId,
            batchNumber: item.batchNumber,
            qty: item.qty,
            unitCost: item.unitCost,
            expiresOn: item.expiresOn,
          });
        }

        await client.query("COMMIT");
        return {
          id: receiptResult.rows[0].id,
          invoiceNo: receiptResult.rows[0].invoiceNo,
          items: resultItems,
        };
      } catch (error) {
        await rollback(client);
        if (isUniqueViolation(error)) {
          throw new ApiError(
            409,
            "CONFLICT",
            "Nomor faktur tersebut sudah dicatat untuk pemasok ini",
          );
        }
        if (isForeignKeyViolation(error)) {
          throw new ApiError(400, "VALIDATION_ERROR", "Data pemasok atau obat tidak ditemukan");
        }
        throw error;
      } finally {
        client.release();
      }
    },

    async listExpiringBatches(withinDays: number): Promise<ExpiringBatch[]> {
      const result = await pool.query<ExpiringBatch>(
        `SELECT
           b.id::text,
           b.medicine_id::text AS "medicineId",
           m.name AS "medicineName",
           b.batch_number AS "batchNumber",
           b.qty_on_hand AS "qtyOnHand",
           b.expires_on::text AS "expiresOn",
           (b.expires_on < CURRENT_DATE) AS "isExpired",
           b.is_synthetic AS "isSynthetic"
         FROM batches b
         JOIN medicines m ON m.id = b.medicine_id
         WHERE b.qty_on_hand > 0
           AND b.expires_on <= CURRENT_DATE + $1::integer
         ORDER BY b.expires_on, m.name, b.id`,
        [withinDays],
      );
      return result.rows;
    },
  };
}

function isUniqueViolation(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

function isForeignKeyViolation(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23503";
}
