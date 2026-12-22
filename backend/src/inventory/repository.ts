import { randomUUID } from "node:crypto";
import { writeAudit } from "../audit/write.js";
import type { Pool, PoolClient } from "pg";
import { ApiError } from "../errors/api-error.js";
import { minorUnitsToNumber, parseMoneyToMinorUnits } from "../sales/money.js";
import type {
  BatchExpiryUpdateInput,
  BatchExpiryUpdateResult,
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
  ReceiptDetail,
  ReceiptListQuery,
  ReceiptListResult,
  StockAdjustmentInput,
  StockAdjustmentResult,
  Supplier,
  StockListResult,
  UpdateMedicineInput,
  UpdateSupplierInput,
} from "./types.js";

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeSearch(value: string): string[] {
  const tokens = normalizeSearch(value)
    .split(" ")
    .filter((t) => t.length > 0);
  return [...new Set(tokens)].slice(0, 6);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function fuzzyScore(query: string, candidate: string): number {
  const q = normalizeSearch(query);
  const c = normalizeSearch(candidate);
  if (!q || !c) return 0;
  if (c.includes(q)) return 1;
  const tokens = q.split(" ").filter(Boolean);
  const words = c.split(" ").filter(Boolean);
  let score = 0;
  for (const token of tokens) {
    let best = 0;
    for (const word of words) {
      if (word.includes(token)) {
        best = Math.max(best, 1);
        continue;
      }
      const dist = levenshtein(token, word);
      const maxLen = Math.max(token.length, word.length) || 1;
      best = Math.max(best, 1 - dist / maxLen);
    }
    // also compare against whole candidate
    const distWhole = levenshtein(token, c);
    best = Math.max(best, 1 - distWhole / Math.max(token.length, c.length, 1));
    score += best;
  }
  return score / tokens.length;
}

function buildSearchWhere(
  search: string | undefined,
  activeOnly: boolean | undefined,
  startIndex: number,
): { where: string; params: unknown[]; tokens: string[] } {
  const params: unknown[] = [];
  const clauses: string[] = [];
  if (activeOnly) {
    clauses.push("m.is_active = true");
  }
  const tokens = tokenizeSearch(search ?? "");
  if (tokens.length > 0) {
    tokens.forEach((token, i) => {
      params.push(`%${token}%`);
      const idx = startIndex + i;
      clauses.push(`(m.name ILIKE $${idx} OR c.name ILIKE $${idx})`);
    });
  } else if (search && search.trim()) {
    // fallback: use raw trimmed
    params.push(`%${search.trim()}%`);
    const idx = startIndex;
    clauses.push(`(m.name ILIKE $${idx} OR c.name ILIKE $${idx})`);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params, tokens };
}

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

    async createCategory(name, actorId): Promise<Category> {
      try {
        const result = await pool.query<Category>(
          `INSERT INTO categories (name)
           VALUES ($1)
           RETURNING id::text, name`,
          [name],
        );
        const row = result.rows[0];
        await writeAudit(pool, {
          actorId,
          action: "CATEGORY_CREATED",
          entityType: "category",
          entityId: row.id,
          metadata: { name: row.name },
        });
        return row;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Kategori dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async updateCategory(id, name, actorId): Promise<Category | null> {
      const before = await pool.query<Category>(
        `SELECT id::text, name FROM categories WHERE id = $1`,
        [id],
      );
      if (!before.rows[0]) return null;
      try {
        const result = await pool.query<Category>(
          `UPDATE categories
           SET name = $2
           WHERE id = $1
           RETURNING id::text, name`,
          [id, name],
        );
        const row = result.rows[0] ?? null;
        if (row) {
          await writeAudit(pool, {
            actorId,
            action: "CATEGORY_UPDATED",
            entityType: "category",
            entityId: id,
            metadata: { before: { name: before.rows[0].name }, after: { name: row.name } },
          });
        }
        return row;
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
         ORDER BY name`,
      );
      return result.rows;
    },

    async createSupplier(name, isSynthetic, actorId): Promise<Supplier> {
      try {
        const result = await pool.query<Supplier>(
          `INSERT INTO suppliers (name, is_synthetic)
           VALUES ($1, $2)
           RETURNING id::text, name, is_active AS "isActive"`,
          [name, isSynthetic],
        );
        const row = result.rows[0];
        await writeAudit(pool, {
          actorId,
          action: "SUPPLIER_CREATED",
          entityType: "supplier",
          entityId: row.id,
          metadata: { name: row.name, isActive: row.isActive },
        });
        return row;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Pemasok dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async updateSupplier(id, input: UpdateSupplierInput, actorId): Promise<Supplier | null> {
      const before = await pool.query<Supplier>(
        `SELECT id::text, name, is_active AS "isActive" FROM suppliers WHERE id = $1`,
        [id],
      );
      if (!before.rows[0]) return null;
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
        const row = result.rows[0] ?? null;
        if (row) {
          await writeAudit(pool, {
            actorId,
            action: "SUPPLIER_UPDATED",
            entityType: "supplier",
            entityId: id,
            metadata: { before: before.rows[0], after: row },
          });
        }
        return row;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Pemasok dengan nama tersebut sudah ada");
        }
        throw error;
      }
    },

    async listMedicines({
      search,
      activeOnly,
      page,
      limit,
    }: MedicineListQuery): Promise<MedicineListResult> {
      const offset = (page - 1) * limit;
      const { where, params } = buildSearchWhere(search, activeOnly, 1);
      const limitIdx = params.length + 1;
      const offsetIdx = params.length + 2;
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
           ${where}
           ORDER BY m.name, m.id
           LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
          [...params, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           ${where}`,
          params,
        ),
      ]);

      const total = countResult.rows[0]?.total ?? 0;
      if (total > 0 || !search?.trim()) {
        return { items: medicinesResult.rows.map(mapMedicine), page, limit, total };
      }

      // Fuzzy fallback for typos: rank in-memory when tokenized ILIKE finds nothing.
      const candidateWhere = activeOnly ? "WHERE m.is_active = true" : "";
      const candidates = await pool.query<MedicineRow>(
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
         ${candidateWhere}
         ORDER BY m.name, m.id
         LIMIT 2000`,
      );
      const q = search.trim();
      const scored = candidates.rows
        .map((row) => {
          const nameScore = fuzzyScore(q, row.name);
          const catScore = fuzzyScore(q, row.categoryName) * 0.7;
          const combined = Math.max(nameScore, catScore);
          return { row, score: combined };
        })
        .filter((entry) => entry.score >= 0.45)
        .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name, "id"));

      const paged = scored.slice(offset, offset + limit).map((entry) => mapMedicine(entry.row));
      return { items: paged, page, limit, total: scored.length };
    },

    async listStock({
      search,
      activeOnly,
      page,
      limit,
    }: MedicineListQuery): Promise<StockListResult> {
      const offset = (page - 1) * limit;
      const { where, params } = buildSearchWhere(search, activeOnly, 1);
      const limitIdx = params.length + 1;
      const offsetIdx = params.length + 2;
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
             ${where}
             ORDER BY m.name, m.id
             LIMIT $${limitIdx} OFFSET $${offsetIdx}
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
          [...params, limit, offset],
        ),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           ${where}`,
          params,
        ),
      ]);

      const total = countResult.rows[0]?.total ?? 0;
      if (total > 0 || !search?.trim()) {
        return { items: stockResult.rows, page, limit, total };
      }

      // Fuzzy fallback for stock search
      const candidates = await pool.query<MedicineStockRow>(
        `WITH filtered_medicines AS (
           SELECT m.id, m.category_id, c.name AS category_name, m.name, m.unit, m.is_active, m.is_synthetic
           FROM medicines m
           JOIN categories c ON c.id = m.category_id
           ORDER BY m.name, m.id
           LIMIT 2000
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
         GROUP BY m.id, m.category_id, m.category_name, m.name, m.unit, m.is_active, m.is_synthetic
         ORDER BY m.name, m.id`,
      );
      const q = search.trim();
      const scored = candidates.rows
        .map((row) => ({
          row,
          score: Math.max(fuzzyScore(q, row.medicineName), fuzzyScore(q, row.categoryName) * 0.7),
        }))
        .filter((entry) => entry.score >= 0.45)
        .sort(
          (a, b) => b.score - a.score || a.row.medicineName.localeCompare(b.row.medicineName, "id"),
        );
      return {
        items: scored.slice(offset, offset + limit).map((entry) => entry.row),
        page,
        limit,
        total: scored.length,
      };
    },

    async createMedicine(input: CreateMedicineInput, actorId: string): Promise<Medicine> {
      const dup = await pool.query(
        `SELECT 1 FROM medicines WHERE lower(name) = lower($1) LIMIT 1`,
        [input.name],
      );
      if (dup.rowCount) {
        throw new ApiError(409, "CONFLICT", "Obat dengan nama tersebut sudah ada");
      }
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
        const row = mapMedicine(result.rows[0]);
        await writeAudit(pool, {
          actorId,
          action: "MEDICINE_CREATED",
          entityType: "medicine",
          entityId: row.id,
          metadata: {
            name: row.name,
            categoryId: row.categoryId,
            unit: row.unit,
            sellingPrice: row.sellingPrice,
          },
        });
        return row;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Obat dengan nama tersebut sudah ada");
        }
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

        if (input.name && input.name.toLowerCase() !== previous.name.toLowerCase()) {
          const dup = await client.query(
            `SELECT 1 FROM medicines WHERE lower(name) = lower($1) AND id <> $2 LIMIT 1`,
            [input.name, id],
          );
          if (dup.rowCount) {
            throw new ApiError(409, "CONFLICT", "Obat dengan nama tersebut sudah ada");
          }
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

        const next = mapMedicine(result.rows[0]);
        const beforeMapped = mapMedicine(previous);
        const changed: Record<string, { before: unknown; after: unknown }> = {};
        for (const key of [
          "categoryId",
          "categoryName",
          "name",
          "unit",
          "sellingPrice",
          "isActive",
        ] as const) {
          if (beforeMapped[key] !== next[key])
            changed[key] = { before: beforeMapped[key], after: next[key] };
        }
        if (Object.keys(changed).length > 0) {
          await writeAudit(client, {
            actorId,
            action: "MEDICINE_UPDATED",
            entityType: "medicine",
            entityId: id,
            reason: input.reason ?? null,
            metadata: { changed },
          });
        }

        if (input.sellingPrice !== undefined && nextPrice !== previous.sellingPrice) {
          await client.query(
            `INSERT INTO price_history (medicine_id, old_price, new_price, reason, actor_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, previous.sellingPrice, nextPrice, input.reason, actorId],
          );
          await writeAudit(client, {
            actorId,
            action: "PRICE_CHANGED",
            entityType: "medicine",
            entityId: id,
            reason: input.reason ?? null,
            metadata: { oldPrice: previous.sellingPrice, newPrice: nextPrice },
          });
        }

        await client.query("COMMIT");
        return next;
      } catch (error) {
        await rollback(client);
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "CONFLICT", "Obat dengan nama tersebut sudah ada");
        }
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
        pool.query<PriceHistoryRow & { actorName: string | null }>(
          `SELECT
             ph.id::text,
             ph.old_price::text AS "oldPrice",
             ph.new_price::text AS "newPrice",
             ph.reason,
             ph.actor_id::text AS "actorId",
             u.name AS "actorName",
             ph.created_at::text AS "createdAt"
           FROM price_history ph
           LEFT JOIN users u ON u.id = ph.actor_id
           WHERE ph.medicine_id = $1
           ORDER BY ph.created_at DESC, ph.id DESC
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
          const unitCost = moneyToDecimal(item.unitCost);
          const isSynthetic = input.isSynthetic || supplier.isSynthetic || medicine.isSynthetic;

          // merge rule: same (medicine, batch_number)
          const existingBatch = await client.query<{
            id: string;
            expiresOn: string;
            unitCost: string;
          }>(
            `SELECT id::text, expires_on::text AS "expiresOn", unit_cost::text AS "unitCost"
             FROM batches WHERE medicine_id = $1 AND batch_number = $2
             FOR UPDATE`,
            [item.medicineId, item.batchNumber],
          );
          let batchId: string;
          if (existingBatch.rows[0]) {
            const ex = existingBatch.rows[0];
            if (ex.expiresOn !== item.expiresOn) {
              throw new ApiError(
                409,
                "CONFLICT",
                `Nomor batch ${item.batchNumber} sudah ada dengan tanggal kedaluwarsa berbeda`,
              );
            }
            batchId = ex.id;
            await client.query(
              `UPDATE batches SET qty_on_hand = qty_on_hand + $1, updated_at = now() WHERE id = $2`,
              [item.qty, batchId],
            );
          } else {
            batchId = randomUUID();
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
          }

          await client.query(
            `INSERT INTO goods_receipt_items (receipt_id, medicine_id, batch_id, qty, unit_cost)
             VALUES ($1, $2, $3, $4, $5)`,
            [receiptId, item.medicineId, batchId, item.qty, unitCost],
          );
          await client.query(
            `INSERT INTO stock_movements (
               batch_id, medicine_id, movement_type, qty_delta, ref_type, ref_id, actor_id, reason
             )
             VALUES ($1, $2, 'penerimaan', $3, 'goods_receipt', $4, $5, $6)`,
            [
              batchId,
              item.medicineId,
              item.qty,
              receiptId,
              actorId,
              `Penerimaan faktur ${input.invoiceNo}`,
            ],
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

        await writeAudit(client, {
          actorId,
          action: "RECEIPT_CREATED",
          entityType: "goods_receipt",
          entityId: receiptId,
          metadata: {
            invoiceNo: input.invoiceNo,
            supplierId: input.supplierId,
            itemCount: resultItems.length,
            totalQty: resultItems.reduce((n, i) => n + i.qty, 0),
          },
        });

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

    async listReceipts({ page, limit }: ReceiptListQuery): Promise<ReceiptListResult> {
      const offset = (page - 1) * limit;
      const [rows, count] = await Promise.all([
        pool.query<{
          id: string;
          invoiceNo: string;
          supplierId: string;
          supplierName: string;
          receivedBy: string;
          receivedByName: string | null;
          createdAt: string;
          itemCount: number;
          totalQty: number;
        }>(
          `SELECT
             r.id::text,
             r.invoice_no AS "invoiceNo",
             r.supplier_id::text AS "supplierId",
             s.name AS "supplierName",
             r.received_by::text AS "receivedBy",
             u.name AS "receivedByName",
             r.created_at::text AS "createdAt",
             count(i.id)::int AS "itemCount",
             COALESCE(sum(i.qty), 0)::int AS "totalQty"
           FROM goods_receipts r
           JOIN suppliers s ON s.id = r.supplier_id
           LEFT JOIN users u ON u.id = r.received_by
           LEFT JOIN goods_receipt_items i ON i.receipt_id = r.id
           GROUP BY r.id, r.invoice_no, r.supplier_id, s.name, r.received_by, u.name, r.created_at
           ORDER BY r.created_at DESC, r.id DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset],
        ),
        pool.query<{ total: number }>(`SELECT count(*)::int AS total FROM goods_receipts`),
      ]);
      return { items: rows.rows, page, limit, total: count.rows[0]?.total ?? 0 };
    },

    async findReceiptById(id: string): Promise<ReceiptDetail | null> {
      const head = await pool.query<{
        id: string;
        invoiceNo: string;
        supplierId: string;
        supplierName: string;
        receivedBy: string;
        receivedByName: string | null;
        createdAt: string;
      }>(
        `SELECT r.id::text, r.invoice_no AS "invoiceNo", r.supplier_id::text AS "supplierId",
                s.name AS "supplierName", r.received_by::text AS "receivedBy", u.name AS "receivedByName",
                r.created_at::text AS "createdAt"
         FROM goods_receipts r
         JOIN suppliers s ON s.id = r.supplier_id
         LEFT JOIN users u ON u.id = r.received_by
         WHERE r.id = $1`,
        [id],
      );
      const receipt = head.rows[0];
      if (!receipt) return null;
      const items = await pool.query<{
        medicineId: string;
        medicineName: string;
        unit: string;
        batchId: string;
        batchNumber: string;
        qty: number;
        unitCost: string;
        expiresOn: string;
      }>(
        `SELECT i.medicine_id::text AS "medicineId", m.name AS "medicineName", m.unit,
                i.batch_id::text AS "batchId", b.batch_number AS "batchNumber",
                i.qty, i.unit_cost::text AS "unitCost", b.expires_on::text AS "expiresOn"
         FROM goods_receipt_items i
         JOIN medicines m ON m.id = i.medicine_id
         JOIN batches b ON b.id = i.batch_id
         WHERE i.receipt_id = $1
         ORDER BY m.name, b.batch_number`,
        [id],
      );
      return {
        ...receipt,
        items: items.rows.map((r) => ({
          ...r,
          unitCost: minorUnitsToNumber(parseMoneyToMinorUnits(r.unitCost)),
        })),
      };
    },

    async createStockAdjustment(
      input: StockAdjustmentInput,
      actorId: string,
    ): Promise<StockAdjustmentResult> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const batchRes = await client.query<{
          id: string;
          medicineId: string;
          batchNumber: string;
          qtyOnHand: number;
        }>(
          `SELECT id::text, medicine_id::text AS "medicineId", batch_number AS "batchNumber", qty_on_hand AS "qtyOnHand"
           FROM batches WHERE id = $1 FOR UPDATE`,
          [input.batchId],
        );
        const batch = batchRes.rows[0];
        if (!batch) throw new ApiError(404, "NOT_FOUND", "Batch tidak ditemukan");
        const delta = input.qtyPhysical - batch.qtyOnHand;
        if (delta !== 0) {
          await client.query(
            `UPDATE batches SET qty_on_hand = $1, updated_at = now() WHERE id = $2`,
            [input.qtyPhysical, batch.id],
          );
          await client.query(
            `INSERT INTO stock_movements (batch_id, medicine_id, movement_type, qty_delta, reason, ref_type, ref_id, actor_id)
             VALUES ($1, $2, 'opname', $3, $4, 'stock_adjustment', $1, $5)`,
            [batch.id, batch.medicineId, delta, input.reason, actorId],
          );
        }
        await writeAudit(client, {
          actorId,
          action: "STOCK_ADJUSTED",
          entityType: "batch",
          entityId: batch.id,
          reason: input.reason,
          metadata: {
            medicineId: batch.medicineId,
            batchNumber: batch.batchNumber,
            qtyBefore: batch.qtyOnHand,
            qtyAfter: input.qtyPhysical,
            delta,
          },
        });
        await client.query("COMMIT");
        return {
          batchId: batch.id,
          medicineId: batch.medicineId,
          batchNumber: batch.batchNumber,
          qtyBefore: batch.qtyOnHand,
          qtyAfter: input.qtyPhysical,
          delta,
        };
      } catch (error) {
        await rollback(client);
        throw error;
      } finally {
        client.release();
      }
    },

    async updateBatchExpiry(
      id: string,
      input: BatchExpiryUpdateInput,
      actorId: string,
    ): Promise<BatchExpiryUpdateResult> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const batchRes = await client.query<{
          id: string;
          medicineId: string;
          batchNumber: string;
          expiresOn: string;
        }>(
          `SELECT id::text, medicine_id::text AS "medicineId", batch_number AS "batchNumber", expires_on::text AS "expiresOn"
           FROM batches WHERE id = $1 FOR UPDATE`,
          [id],
        );
        const batch = batchRes.rows[0];
        if (!batch) throw new ApiError(404, "NOT_FOUND", "Batch tidak ditemukan");
        const expiresOnBefore = batch.expiresOn;
        const changed = expiresOnBefore !== input.expiresOn;
        if (changed) {
          await client.query(
            `UPDATE batches SET expires_on = $1, updated_at = now() WHERE id = $2`,
            [input.expiresOn, batch.id],
          );
        }
        await writeAudit(client, {
          actorId,
          action: "BATCH_EXPIRY_UPDATED",
          entityType: "batch",
          entityId: batch.id,
          reason: input.reason,
          metadata: {
            expiresOnBefore,
            expiresOnAfter: input.expiresOn,
            changed,
            batchNumber: batch.batchNumber,
          },
        });
        await client.query("COMMIT");
        return {
          batchId: batch.id,
          medicineId: batch.medicineId,
          batchNumber: batch.batchNumber,
          expiresOnBefore,
          expiresOnAfter: input.expiresOn,
          changed,
        };
      } catch (error) {
        await rollback(client);
        throw error;
      } finally {
        client.release();
      }
    },

    async listStockMovements(query: { page: number; limit: number }) {
      const offset = (query.page - 1) * query.limit;
      const [rows, count] = await Promise.all([
        pool.query<{
          id: string;
          medicine_name: string;
          batch_number: string | null;
          movement_type: string;
          qty_delta: number;
          reason: string | null;
          ref_type: string | null;
          ref_id: string | null;
          actor_name: string | null;
          created_at: Date;
        }>(
          `SELECT sm.id::text, m.name AS medicine_name, b.batch_number, sm.movement_type,
                  sm.qty_delta::int AS qty_delta, sm.reason, sm.ref_type, sm.ref_id::text,
                  u.name AS actor_name, sm.created_at
             FROM stock_movements sm
             JOIN medicines m ON m.id = sm.medicine_id
             LEFT JOIN batches b ON b.id = sm.batch_id
             LEFT JOIN users u ON u.id = sm.actor_id
            ORDER BY sm.created_at DESC, sm.id DESC
            LIMIT $1 OFFSET $2`,
          [query.limit, offset],
        ),
        pool.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM stock_movements"),
      ]);
      return {
        items: rows.rows.map((r) => ({
          id: r.id,
          medicineName: r.medicine_name,
          batchNumber: r.batch_number,
          movementType: r.movement_type,
          qtyDelta: Number(r.qty_delta),
          reason: r.reason,
          refType: r.ref_type,
          refId: r.ref_id,
          actorName: r.actor_name,
          createdAt: r.created_at.toISOString(),
        })),
        page: query.page,
        limit: query.limit,
        total: count.rows[0]?.total ?? 0,
      };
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
