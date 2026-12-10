import { randomBytes } from "node:crypto";
import { log } from "node:console";
import process from "node:process";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

if (process.env.NODE_ENV === "production") {
  throw new Error("Synthetic seed is disabled when NODE_ENV=production");
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const ids = {
  systemUser: "00000000-0000-4000-8000-000000000401",
  category: "00000000-0000-4000-8000-000000000402",
  supplier: "00000000-0000-4000-8000-000000000403",
  medicineA: "00000000-0000-4000-8000-000000000404",
  medicineB: "00000000-0000-4000-8000-000000000405",
  medicineInactive: "00000000-0000-4000-8000-000000000406",
  batchA: "00000000-0000-4000-8000-000000000407",
  batchA2: "00000000-0000-4000-8000-000000000408",
  batchBExpired: "00000000-0000-4000-8000-000000000409",
  receipt: "00000000-0000-4000-8000-000000000410",
  receiptItemA1: "00000000-0000-4000-8000-000000000411",
  receiptItemA2: "00000000-0000-4000-8000-000000000412",
  receiptItemB: "00000000-0000-4000-8000-000000000413",
  userOwner: "00000000-0000-4000-8000-000000000414",
  userAdmin: "00000000-0000-4000-8000-000000000415",
  userCashier: "00000000-0000-4000-8000-000000000416",
};

const client = await pool.connect();
try {
  await client.query("BEGIN");
  const disabledPasswordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
  const testingPasswordHash = await bcrypt.hash("12345", 12);
  await client.query(
    `INSERT INTO users (id, name, username, password_hash, role, is_active, is_synthetic)
     VALUES ($1, 'Seed Sistem [SINTETIS]', 'synthetic_seed_system', $2, 'admin', false, true)
     ON CONFLICT (id) DO NOTHING`,
    [ids.systemUser, disabledPasswordHash],
  );
  await client.query(
    `INSERT INTO users (id, name, username, password_hash, role, is_active, is_synthetic)
     VALUES
       ($1, 'Owner Testing [SINTETIS]', 'owner', $4, 'pemilik', true, true),
       ($2, 'Admin Testing [SINTETIS]', 'admin', $4, 'admin', true, true),
       ($3, 'Kasir Testing [SINTETIS]', 'kasir', $4, 'kasir', true, true)
     ON CONFLICT (username) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           is_active = EXCLUDED.is_active,
           is_synthetic = EXCLUDED.is_synthetic`,
    [ids.userOwner, ids.userAdmin, ids.userCashier, testingPasswordHash],
  );
  await client.query(
    `INSERT INTO categories (id, name)
     VALUES ($1, 'Kategori Demo [SINTETIS]')
     ON CONFLICT (id) DO NOTHING`,
    [ids.category],
  );
  await client.query(
    `INSERT INTO suppliers (id, name, is_synthetic)
     VALUES ($1, 'Pemasok Demo [SINTETIS]', true)
     ON CONFLICT (id) DO NOTHING`,
    [ids.supplier],
  );
  await client.query(
    `INSERT INTO medicines (id, category_id, name, unit, selling_price, is_synthetic)
     VALUES
       ($1, $4, 'Produk Demo A [SINTETIS]', 'unit', 1200.00, true),
       ($2, $4, 'Produk Demo B [SINTETIS]', 'unit', 2500.00, true),
       ($3, $4, 'Produk Demo Nonaktif [SINTETIS]', 'unit', 900.00, true)
     ON CONFLICT (id) DO NOTHING`,
    [ids.medicineA, ids.medicineB, ids.medicineInactive, ids.category],
  );
  await client.query(
    `UPDATE medicines SET is_active = false
     WHERE id = $1 AND is_synthetic = true`,
    [ids.medicineInactive],
  );
  await client.query(
    `INSERT INTO goods_receipts (id, supplier_id, invoice_no, received_by, is_synthetic)
     VALUES ($1, $2, 'FAKTUR-DEMO-SINTETIS', $3, true)
     ON CONFLICT (id) DO NOTHING`,
    [ids.receipt, ids.supplier, ids.systemUser],
  );
  await client.query(
    `INSERT INTO batches (
       id, medicine_id, batch_number, qty_on_hand, unit_cost, expires_on, is_synthetic
     )
     VALUES
       ($1, $4, 'BATCH-DEMO-A1-SINTETIS', 25, 700.00, CURRENT_DATE + 14, true),
       ($2, $4, 'BATCH-DEMO-A2-SINTETIS', 10, 800.00, CURRENT_DATE + 45, true),
       ($3, $5, 'BATCH-DEMO-B-EXPIRED-SINTETIS', 8, 1500.00, CURRENT_DATE - 1, true)
     ON CONFLICT (id) DO NOTHING`,
    [ids.batchA, ids.batchA2, ids.batchBExpired, ids.medicineA, ids.medicineB],
  );
  await client.query(
    `INSERT INTO goods_receipt_items (id, receipt_id, medicine_id, batch_id, qty, unit_cost)
     VALUES
       ($1, $4, $5, $7, 25, 700.00),
       ($2, $4, $5, $8, 10, 800.00),
       ($3, $4, $6, $9, 8, 1500.00)
     ON CONFLICT (id) DO NOTHING`,
    [
      ids.receiptItemA1,
      ids.receiptItemA2,
      ids.receiptItemB,
      ids.receipt,
      ids.medicineA,
      ids.medicineB,
      ids.batchA,
      ids.batchA2,
      ids.batchBExpired,
    ],
  );
  await client.query(
    `INSERT INTO stock_movements (
       batch_id, medicine_id, movement_type, qty_delta, reason, ref_type, ref_id, actor_id
     )
     SELECT b.id, b.medicine_id, 'penerimaan', b.qty_on_hand, 'Seed lokal [SINTETIS]',
            'goods_receipt', $1, $2
     FROM batches b
     WHERE b.id = ANY($3::uuid[])
       AND NOT EXISTS (
         SELECT 1 FROM stock_movements sm
         WHERE sm.batch_id = b.id AND sm.ref_id = $1 AND sm.ref_type = 'goods_receipt'
       )`,
    [ids.receipt, ids.systemUser, [ids.batchA, ids.batchA2, ids.batchBExpired]],
  );
  await client.query("COMMIT");
  log("Synthetic local fixtures are ready. No real pharmacy data was added.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
