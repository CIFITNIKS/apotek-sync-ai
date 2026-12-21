import process from "node:process";
import { existsSync, readFileSync } from "node:fs";
import * as XLSX from "@e965/xlsx";
import { Pool } from "pg";

// Import data asli apotek ke database (kontrak: agent/APOTEKSYNC_ERD_KONTRAK_v1.md bagian 9).
// - Suplier (PBF) dari docs/Belanja Obat (1).xlsx
// - Master obat + harga dari docs/Gen Z Punya (1).xlsx (sheet Stock + Price List Obat)
// - Stok awal + penjualan harian Mei-Desember 2026 (backdated, is_synthetic=false)
// - unit_cost = modal x 1.11 (PPN 11% masuk HPP - keputusan #9 kontrak)
// - Transfer T1-T4 dianggap masuk di awal bulan sheet (dilaporkan di ringkasan)
// - Batch inisial: nomor AWAL-2026, expires_on = +2 tahun dari tanggal import (asumsi)
// Jalankan: npx dotenv -e .env -- node database/import-apotek.mjs

const GENZ_PATH = "docs/Gen Z Punya (1).xlsx";
const BELANJA_PATH = "docs/Belanja Obat (1).xlsx";
const BATCH_NO = "AWAL-2026";
const PPN_FACTOR = 1.11;

const stats = {
  suppliersCreated: 0,
  medicinesCreated: 0,
  medicinesPriceUpdated: 0,
  priceHistory: 0,
  batchesCreated: 0,
  transfers: 0,
  salesCreated: 0,
  saleItems: 0,
  movements: 0,
  skippedItems: [],
  errors: [],
};

function fatal(message) {
  console.error(`[FATAL] ${message}`);
  process.exit(1);
}

function num(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value == null || value === "") return 0;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function norm(value) {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ");
}

// Baris ringkasan/bukan obat (mis. "Total Pemasukan Harian") - jangan masuk universe
function isJunkRow(name) {
  return (
    /^(total|sub.?total)\b/i.test(String(name).trim()) || /pemasukan harian/i.test(String(name))
  );
}

function serialToDate(serial) {
  return new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000);
}

const MONTHS = {
  januari: 1,
  februari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  nov: 11,
  november: 11,
  desember: 12,
};

function sheetMonth(name) {
  const lower = name.trim().toLowerCase();
  for (const [key, month] of Object.entries(MONTHS)) {
    if (lower.includes(key)) {
      const yearMatch = lower.match(/\b(20\d{2})\b/);
      return { month, year: yearMatch ? Number(yearMatch[1]) : 2026 };
    }
  }
  return null;
}

function remapDate(serial, month, year) {
  const day = serialToDate(serial).getUTCDate();
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1, Math.min(day, lastDay)));
}

function ymd(date) {
  return date.toISOString().slice(0, 10);
}

function aoa(worksheet) {
  return XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: null });
}

function findRow(rows, label) {
  const target = norm(label);
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i] || [];
    if (row.some((cell) => typeof cell === "string" && norm(cell) === target)) return i;
  }
  return -1;
}

function colOf(header, label, from = 0) {
  const target = norm(label);
  for (let i = from; i < header.length; i += 1) {
    if (typeof header[i] === "string" && norm(header[i]) === target) return i;
  }
  return -1;
}

function readWorkbook(path) {
  if (!existsSync(path)) fatal(`File tidak ditemukan: ${path}`);
  const buffer = readFileSync(path);
  return XLSX.read(buffer, { type: "buffer", cellDates: false });
}

// --- Parser: sheet Stock (master stok + harga modal) ---
function parseStock(workbook) {
  const sheetName = workbook.SheetNames.find((n) => norm(n) === "stock");
  if (!sheetName) fatal('Sheet "Stock" tidak ditemukan di Gen Z Punya');
  const rows = aoa(workbook.Sheets[sheetName]);
  const headerIdx = findRow(rows, "Nama Obat");
  const header = rows[headerIdx];
  const nameCol = colOf(header, "Nama Obat");
  const stokCol = colOf(header, "Jumlah Stok satuan");
  const unitCol = stokCol >= 0 ? colOf(header, "Satuan", stokCol + 1) : colOf(header, "Satuan");
  const modalCol = colOf(header, "Harga modal satuan");
  const hargaCol = colOf(header, "Harga Jual");
  const out = new Map();
  for (const row of rows.slice(headerIdx + 1)) {
    const name = row?.[nameCol];
    if (typeof name !== "string" || !name.trim()) continue;
    if (isJunkRow(name)) continue;
    const key = norm(name);
    if (out.has(key)) continue;
    out.set(key, {
      name: name.trim(),
      unit: typeof row?.[unitCol] === "string" ? row[unitCol].trim() : "",
      stock: num(row?.[stokCol]),
      modal: num(row?.[modalCol]),
      hargaJual: hargaCol >= 0 ? num(row?.[hargaCol]) : 0,
    });
  }
  return out;
}

// --- Parser: sheet Price List Obat ---
function parsePriceList(workbook) {
  const sheetName = workbook.SheetNames.find((n) => norm(n).includes("price list"));
  if (!sheetName) return new Map();
  const rows = aoa(workbook.Sheets[sheetName]);
  const headerIdx = findRow(rows, "Nama Obat");
  const header = rows[headerIdx];
  const nameCol = colOf(header, "Nama Obat");
  const hargaCol = colOf(header, "Harga Jual");
  const out = new Map();
  for (const row of rows.slice(headerIdx + 1)) {
    const name = row?.[nameCol];
    if (typeof name !== "string" || !name.trim()) continue;
    const harga = num(row?.[hargaCol]);
    if (harga > 0 && !out.has(norm(name))) out.set(norm(name), harga);
  }
  return out;
}

// --- Parser: sheet bulanan (Mei..Desember) ---
function parseMonthlySheet(workbook, sheetName) {
  const period = sheetMonth(sheetName);
  if (!period) return null;
  const rows = aoa(workbook.Sheets[sheetName]);
  const headerIdx = findRow(rows, "Nama Obat");
  if (headerIdx < 0) return null;
  const header = rows[headerIdx];
  const subHeader = rows[headerIdx + 1] || [];
  const nameCol = colOf(header, "Nama Obat");
  const awalCol = colOf(header, "Stok Awal");
  const jumlahReal = colOf(header, "Jumlah Stok satuan");
  const unitCol =
    jumlahReal >= 0 ? colOf(header, "Satuan", jumlahReal + 1) : colOf(header, "Satuan");
  const hargaCol = colOf(header, "Harga Obat");
  const tCols = ["T1", "T2", "T3", "T4"].map((label) => colOf(header, label));

  // Grup tanggal: kolom sub-header "Terjual", tanggal = serial di header sebelah kiri
  const dateGroups = [];
  for (let c = 0; c < subHeader.length; c += 1) {
    if (norm(subHeader[c] ?? "") !== "terjual") continue;
    let serial = null;
    for (let left = c; left >= 0; left -= 1) {
      if (typeof header[left] === "number") {
        serial = header[left];
        break;
      }
    }
    if (serial == null) continue;
    dateGroups.push({ terjualCol: c, date: remapDate(serial, period.month, period.year) });
  }
  if (dateGroups.length === 0) return null;

  const entries = [];
  for (const row of rows.slice(headerIdx + 2)) {
    const name = row?.[nameCol];
    if (typeof name !== "string" || !name.trim()) continue;
    if (isJunkRow(name)) continue;
    const transfers = [];
    tCols.forEach((col, i) => {
      if (col < 0) return;
      const value = Math.round(num(row?.[col]));
      if (value > 0) transfers.push({ label: `T${i + 1}`, value });
    });
    const sales = {};
    for (const group of dateGroups) {
      const qty = Math.round(num(row?.[group.terjualCol]));
      if (qty > 0) sales[ymd(group.date)] = { qty, date: group.date };
    }
    const opening = awalCol >= 0 ? num(row?.[awalCol]) : num(row?.[jumlahReal]);
    entries.push({
      name: name.trim(),
      key: norm(name),
      unit: typeof row?.[unitCol] === "string" ? row[unitCol].trim() : "",
      harga: hargaCol >= 0 ? num(row?.[hargaCol]) : 0,
      opening,
      transfers,
      sales,
    });
  }
  return { sheetName, month: period.month, year: period.year, dateGroups, entries };
}

// --- Parser: daftar PBF (suppliers) dari Belanja Obat ---
function parseSuppliers(workbook) {
  const out = new Map();
  for (const sheetName of workbook.SheetNames) {
    const rows = aoa(workbook.Sheets[sheetName]);
    const headerIdx = findRow(rows, "PBF");
    if (headerIdx < 0) continue;
    const header = rows[headerIdx];
    const pbfCol = colOf(header, "PBF");
    for (const row of rows.slice(headerIdx + 1)) {
      const value = row?.[pbfCol];
      if (typeof value !== "string" || !value.trim()) continue;
      const key = norm(value);
      if (key === "pbf" || out.has(key)) continue;
      out.set(key, value.trim());
    }
  }
  return out;
}

function logSkip(reason, context) {
  stats.skippedItems.push({ reason, ...context });
}

async function main() {
  console.log("[1/6] Membaca file Excel...");
  const genz = readWorkbook(GENZ_PATH);
  const belanja = readWorkbook(BELANJA_PATH);
  const stockMap = parseStock(genz);
  const priceList = parsePriceList(genz);
  const suppliers = parseSuppliers(belanja);

  const monthlySheets = genz.SheetNames.map((name) => parseMonthlySheet(genz, name))
    .filter((sheet) => sheet !== null)
    .sort((a, b) => a.month - b.month || a.year - b.year);
  if (monthlySheets.length === 0) fatal("Tidak ada sheet bulanan terdeteksi");
  console.log(
    `      Stock: ${stockMap.size} obat | Price list: ${priceList.size} | ` +
      `Sheet bulanan: ${monthlySheets.map((s) => s.sheetName).join(", ")} | PBF: ${suppliers.size}`,
  );

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    console.log("[2/6] Cek apakah import sudah pernah dijalankan...");
    const already = await client.query(
      `(SELECT 1 FROM sales WHERE idempotency_key LIKE 'import:%' LIMIT 1)
       UNION ALL
       (SELECT 1 FROM batches WHERE batch_number = $1 AND is_synthetic = false LIMIT 1)
       UNION ALL
       (SELECT 1 FROM stock_movements WHERE ref_type = 'import' LIMIT 1)`,
      [BATCH_NO],
    );
    if (already.rows.length > 0) {
      if (!process.argv.includes("--force")) {
        fatal(
          "Import sudah pernah dijalankan (ada sales dengan idempotency_key 'import:*'). " +
            "Gunakan --force untuk menghapus data import lama lalu mengulang.",
        );
      }
      console.log("      --force: menghapus data import lama...");
      await client.query("BEGIN");
      try {
        await client.query(
          `DELETE FROM stock_movements m USING sales s
           WHERE m.ref_type = 'sale' AND m.ref_id = s.id AND s.idempotency_key LIKE 'import:%'`,
        );
        await client.query(
          `DELETE FROM sale_items si USING sales s
           WHERE si.sale_id = s.id AND s.idempotency_key LIKE 'import:%'`,
        );
        await client.query(
          `DELETE FROM stock_movements
           WHERE ref_type = 'import'
              OR (movement_type = 'opname' AND reason LIKE 'stok awal import%')`,
        );
        await client.query("DELETE FROM sales WHERE idempotency_key LIKE 'import:%'");
        await client.query("DELETE FROM batches WHERE batch_number = $1 AND is_synthetic = false", [
          BATCH_NO,
        ]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    const ownerResult = await client.query(
      `SELECT id FROM users
       WHERE is_active = true AND is_synthetic = true AND role = 'pemilik'
       ORDER BY CASE WHEN username = 'aimar1' THEN 0 ELSE 1 END, created_at
       LIMIT 1`,
    );
    if (ownerResult.rows.length === 0) {
      fatal(
        "Akun pemilik sintetis tidak ditemukan - jalankan 'npm run db:seed:demo-users' terlebih dahulu",
      );
    }
    const ownerId = ownerResult.rows[0].id;

    const now = new Date();
    const expiresOn = `${now.getFullYear() + 2}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const unitCostCache = new Map();
    const state = new Map();

    // Universe obat = Stock + semua sheet bulanan (tanpa akses DB)
    const universe = new Map();
    for (const [key, rec] of stockMap) {
      universe.set(key, {
        name: rec.name,
        unit: rec.unit,
        stock: rec.stock,
        modal: rec.modal,
        hargaJual: rec.hargaJual,
        monthlyHarga: 0,
        monthlyUnit: "",
      });
    }
    for (const sheet of monthlySheets) {
      for (const entry of sheet.entries) {
        const existing = universe.get(entry.key);
        if (existing) {
          if (entry.harga > 0) existing.monthlyHarga = entry.harga;
          if (!existing.unit && entry.unit) existing.monthlyUnit = entry.unit;
        } else {
          universe.set(entry.key, {
            name: entry.name,
            unit: entry.unit,
            stock: null,
            modal: null,
            hargaJual: 0,
            monthlyHarga: entry.harga,
            monthlyUnit: entry.unit,
          });
        }
      }
    }

    console.log("[3/6] Membuat suplier (PBF), kategori, dan master obat...");
    await client.query("BEGIN");
    try {
      for (const name of suppliers.values()) {
        const result = await client.query(
          `INSERT INTO suppliers (name, is_active, is_synthetic)
           VALUES ($1, true, false) ON CONFLICT (name) DO NOTHING RETURNING id`,
          [name],
        );
        if (result.rows.length > 0) stats.suppliersCreated += 1;
      }

      const categoryResult = await client.query(
        `INSERT INTO categories (name) VALUES ('Umum')
         ON CONFLICT (name) DO NOTHING RETURNING id`,
      );
      let categoryId;
      if (categoryResult.rows.length > 0) {
        categoryId = categoryResult.rows[0].id;
      } else {
        categoryId = (await client.query("SELECT id FROM categories WHERE name = 'Umum'")).rows[0]
          .id;
      }

      const existingResult = await client.query("SELECT id, name, selling_price FROM medicines");
      const existingByNorm = new Map();
      for (const row of existingResult.rows) {
        const key = norm(row.name);
        if (!existingByNorm.has(key)) existingByNorm.set(key, row);
      }

      for (const [key, rec] of universe) {
        const resolvedPrice = priceList.get(key) || rec.hargaJual || rec.monthlyHarga || 0;
        const unit = rec.unit || rec.monthlyUnit || "pcs";
        const existing = existingByNorm.get(key);
        if (existing) {
          if (resolvedPrice > 0 && resolvedPrice !== Number(existing.selling_price)) {
            await client.query("UPDATE medicines SET selling_price = $1 WHERE id = $2", [
              resolvedPrice,
              existing.id,
            ]);
            await client.query(
              `INSERT INTO price_history (medicine_id, old_price, new_price, reason, actor_id)
               VALUES ($1, $2, $3, 'Import data apotek (harga diperbarui)', $4)`,
              [existing.id, existing.selling_price, resolvedPrice, ownerId],
            );
            stats.medicinesPriceUpdated += 1;
            stats.priceHistory += 1;
          }
          state.set(key, {
            id: existing.id,
            name: existing.name.trim(),
            unit,
            price: resolvedPrice,
            running: null,
            batchId: null,
          });
        } else {
          const inserted = await client.query(
            `INSERT INTO medicines (category_id, name, unit, selling_price, is_active, is_synthetic)
             VALUES ($1, $2, $3, $4, true, false) RETURNING id`,
            [categoryId, rec.name.trim(), unit, resolvedPrice],
          );
          stats.medicinesCreated += 1;
          state.set(key, {
            id: inserted.rows[0].id,
            name: rec.name.trim(),
            unit,
            price: resolvedPrice,
            running: null,
            batchId: null,
          });
        }
        unitCostCache.set(key, Math.round((rec.modal || 0) * PPN_FACTOR));
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    async function ensureBatch(st, key, openingQty, reason, createdAt) {
      if (st.batchId) return;
      const unitCost = unitCostCache.get(key) || 0;
      const batch = await client.query(
        `INSERT INTO batches (medicine_id, batch_number, qty_on_hand, unit_cost, expires_on, is_synthetic)
         VALUES ($1, $2, $3, $4, $5, false) RETURNING id`,
        [st.id, BATCH_NO, Math.max(0, Math.round(openingQty)), unitCost, expiresOn],
      );
      st.batchId = batch.rows[0].id;
      st.unitCost = unitCost;
      st.running = Math.max(0, Math.round(openingQty));
      stats.batchesCreated += 1;
      if (st.running > 0) {
        await client.query(
          `INSERT INTO stock_movements (batch_id, medicine_id, movement_type, qty_delta, reason, ref_type, ref_id, actor_id, created_at)
           VALUES ($1, $2, 'opname', $3, $4, 'import', NULL, $5, $6)`,
          [st.batchId, st.id, st.running, reason, ownerId, createdAt],
        );
        stats.movements += 1;
      }
    }

    console.log("[4/6] Mengimpor transfer + penjualan harian per sheet bulanan...");
    for (const sheet of monthlySheets) {
      const sheetStart = new Date(Date.UTC(sheet.year, sheet.month - 1, 1, 5));
      try {
        await client.query("BEGIN");

        // Pass 1: stok awal (batch) + transfer dianggap masuk di awal bulan
        for (const entry of sheet.entries) {
          const st = state.get(entry.key);
          if (!st) continue;
          if (!st.batchId && (entry.opening > 0 || entry.transfers.length > 0)) {
            await ensureBatch(
              st,
              entry.key,
              entry.opening,
              `stok awal import (mulai ${sheet.sheetName})`,
              sheetStart,
            );
          }
          for (const transfer of entry.transfers) {
            if (!st.batchId) {
              await ensureBatch(
                st,
                entry.key,
                0,
                `stok awal import (mulai ${sheet.sheetName})`,
                sheetStart,
              );
            }
            await client.query(
              `INSERT INTO stock_movements (batch_id, medicine_id, movement_type, qty_delta, reason, ref_type, ref_id, actor_id, created_at)
               VALUES ($1, $2, 'penerimaan', $3, $4, 'import', NULL, $5, $6)`,
              [
                st.batchId,
                st.id,
                transfer.value,
                `transfer masuk (data historis ${sheet.sheetName} ${transfer.label})`,
                ownerId,
                sheetStart,
              ],
            );
            st.running += transfer.value;
            stats.transfers += 1;
            stats.movements += 1;
          }
        }

        // Pass 2: penjualan per tanggal (urut tanggal naik)
        const dates = [
          ...new Set(sheet.entries.flatMap((entry) => Object.keys(entry.sales))),
        ].sort();
        for (const dateKey of dates) {
          const date = new Date(`${dateKey}T05:00:00.000Z`);
          const items = [];
          for (const entry of sheet.entries) {
            const sale = entry.sales[dateKey];
            if (!sale) continue;
            const st = state.get(entry.key);
            const price = sale && entry.harga > 0 ? entry.harga : st?.price || 0;
            if (!st || !st.batchId) {
              logSkip("tidak ada batch/stok awal", {
                medicine: entry.name,
                date: dateKey,
                qty: sale.qty,
              });
              continue;
            }
            if (price <= 0) {
              logSkip("harga tidak diketahui (0)", {
                medicine: entry.name,
                date: dateKey,
                qty: sale.qty,
              });
              continue;
            }
            if (st.running < sale.qty) {
              logSkip(`stok tidak cukup (sisa ${st.running})`, {
                medicine: entry.name,
                date: dateKey,
                qty: sale.qty,
              });
              continue;
            }
            items.push({ st, entry, sale, price });
          }
          if (items.length === 0) continue;

          const dateCompact = dateKey.replace(/-/g, "");
          const invoiceNo = `IMP-${dateCompact}-001`;
          const idempotencyKey = `import:${sheet.sheetName}:${dateKey}`;
          const total = items.reduce((sum, item) => sum + item.sale.qty * item.price, 0);
          const saleResult = await client.query(
            `INSERT INTO sales (invoice_no, cashier_id, status, total, idempotency_key, is_synthetic, created_at)
             VALUES ($1, $2, 'selesai', $3, $4, false, $5) RETURNING id`,
            [invoiceNo, ownerId, total, idempotencyKey, date],
          );
          const saleId = saleResult.rows[0].id;
          stats.salesCreated += 1;

          for (const item of items) {
            await client.query(
              `INSERT INTO sale_items (sale_id, medicine_id, batch_id, qty, unit_price_snapshot, unit_cost_snapshot)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [
                saleId,
                item.st.id,
                item.st.batchId,
                item.sale.qty,
                item.price,
                item.st.unitCost ?? 0,
              ],
            );
            await client.query(
              `INSERT INTO stock_movements (batch_id, medicine_id, movement_type, qty_delta, reason, ref_type, ref_id, actor_id, created_at)
               VALUES ($1, $2, 'penjualan', $3, NULL, 'sale', $4, $5, $6)`,
              [item.st.batchId, item.st.id, -item.sale.qty, saleId, ownerId, date],
            );
            item.st.running -= item.sale.qty;
            stats.saleItems += 1;
            stats.movements += 1;
          }
        }

        await client.query("COMMIT");
        console.log(`      ${sheet.sheetName}: OK (akumulasi ${stats.salesCreated} transaksi)`);
      } catch (error) {
        await client.query("ROLLBACK");
        stats.errors.push(`${sheet.sheetName}: ${error.message}`);
        console.error(`      ${sheet.sheetName}: GAGAL - ${error.message}`);
        // Sinkronkan ulang state JS dengan isi DB (transaksi sheet tadi dibatalkan)
        for (const st of state.values()) {
          const row = (
            await client.query(
              `SELECT b.id, b.unit_cost,
                    COALESCE((SELECT SUM(m.qty_delta) FROM stock_movements m WHERE m.batch_id = b.id), 0)::int AS running
             FROM batches b WHERE b.medicine_id = $1 AND b.batch_number = $2 LIMIT 1`,
              [st.id, BATCH_NO],
            )
          ).rows[0];
          st.batchId = row?.id ?? null;
          st.unitCost = row ? Number(row.unit_cost) : null;
          st.running = row ? row.running : null;
        }
      }
    }

    console.log("[5/6] Finalisasi stok obat tanpa transaksi bulanan + validasi...");
    await client.query("BEGIN");
    try {
      for (const [key, st] of state) {
        if (st.batchId) continue;
        const rec = universe.get(key);
        const stockQty = rec?.stock || 0;
        if (stockQty > 0) {
          await ensureBatch(
            st,
            key,
            stockQty,
            "stok awal import (tanpa transaksi bulanan tercatat)",
            new Date(),
          );
        } else {
          st.running = 0;
        }
      }
      // App membaca stok dari batches.qty_on_hand - samakan dengan hasil gerakan
      await client.query(
        `UPDATE batches b SET qty_on_hand = GREATEST(0, sub.total)
         FROM (
           SELECT m.batch_id, SUM(m.qty_delta)::int AS total
           FROM stock_movements m
           JOIN batches b2 ON b2.id = m.batch_id
           WHERE b2.batch_number = $1 AND b2.is_synthetic = false
           GROUP BY m.batch_id
         ) sub
         WHERE b.id = sub.batch_id AND b.qty_on_hand IS DISTINCT FROM GREATEST(0, sub.total)`,
        [BATCH_NO],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    // Validasi: stok sistem vs sheet Desember (sisa terakhir) vs sheet Stock
    const desember = monthlySheets.find((s) => s.month === 12);
    const desemberSisa = new Map();
    if (desember) {
      // Hitung sisa akhir per obat dari kolom "Sisa Stok" terakhir (kanan) pada sheet Desember
      const rows = aoa(genz.Sheets[desember.sheetName]);
      const headerIdx = findRow(rows, "Nama Obat");
      const header = rows[headerIdx];
      const subHeader = rows[headerIdx + 1] || [];
      const nameCol = colOf(header, "Nama Obat");
      const sisaCols = [];
      for (let c = 0; c < subHeader.length; c += 1) {
        if (norm(subHeader[c] ?? "") === "sisa stok") sisaCols.push(c);
      }
      for (const row of rows.slice(headerIdx + 2)) {
        const name = row?.[nameCol];
        if (typeof name !== "string" || !name.trim()) continue;
        let lastSisa = null;
        for (const col of sisaCols) {
          const value = row?.[col];
          if (typeof value === "number") lastSisa = value;
        }
        if (lastSisa != null) desemberSisa.set(norm(name), lastSisa);
      }
    }

    const mismatches = [];
    for (const [key, st] of state) {
      const rec = universe.get(key);
      const targetStock = rec?.stock;
      const targetDesember = desemberSisa.has(key) ? desemberSisa.get(key) : null;
      const running = st.running ?? 0;
      if (
        (targetStock != null && running !== targetStock) ||
        (targetDesember != null && running !== targetDesember)
      ) {
        mismatches.push({
          medicine: st.name,
          running,
          sheetStock: targetStock,
          sheetDesember: targetDesember,
        });
      }
    }

    console.log("[6/6] Laporan import:");
    console.log("─".repeat(60));
    console.log(`  Suplier (PBF) baru        : ${stats.suppliersCreated}`);
    console.log(`  Obat baru dibuat          : ${stats.medicinesCreated}`);
    console.log(
      `  Harga obat diperbarui     : ${stats.medicinesPriceUpdated} (riwayat: ${stats.priceHistory})`,
    );
    console.log(
      `  Batch baru (${BATCH_NO})     : ${stats.batchesCreated} (expires_on asumsi ${expiresOn})`,
    );
    console.log(`  Transfer masuk            : ${stats.transfers} (dianggap awal bulan sheet)`);
    console.log(`  Transaksi penjualan       : ${stats.salesCreated} (${stats.saleItems} item)`);
    console.log(`  Stock movements           : ${stats.movements}`);
    console.log(`  Item terlewat (warning)   : ${stats.skippedItems.length}`);
    for (const skip of stats.skippedItems.slice(0, 15)) {
      console.log(`    - ${skip.date} ${skip.medicine}: ${skip.reason} (qty ${skip.qty})`);
    }
    if (stats.skippedItems.length > 15)
      console.log(`    ... dan ${stats.skippedItems.length - 15} lainnya`);
    console.log(`  Gagal sheet               : ${stats.errors.length}`);
    for (const error of stats.errors) console.log(`    - ${error}`);
    console.log(`  Selisih stok vs rujukan   : ${mismatches.length}`);
    for (const row of mismatches.slice(0, 20)) {
      console.log(
        `    - ${row.medicine}: sistem=${row.running}, stock=${row.sheetStock ?? "-"}, desember=${row.sheetDesember ?? "-"}`,
      );
    }
    if (mismatches.length > 20) console.log(`    ... dan ${mismatches.length - 20} lainnya`);
    console.log("─".repeat(60));

    if (stats.errors.length > 0) {
      console.error("IMPORT SEBAGIAN: ada sheet yang gagal - periksa log di atas.");
      process.exitCode = 1;
    } else {
      console.log(
        "IMPORT SELESAI." +
          (mismatches.length > 0
            ? ` Ada ${mismatches.length} selisih stok untuk review manual (data asli tidak selalu konsisten).`
            : " Validasi stok: nol selisih."),
      );
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("[FATAL]", error instanceof Error ? error.message : error);
  process.exit(1);
});
