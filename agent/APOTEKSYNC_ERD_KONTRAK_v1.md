# ApotekSync AI — ERD & Kontrak API/Data v1

**Status:** Draft untuk review tim (FS ↔ DS ↔ AE) — **belum diimplementasikan**.
**Acuan:** PRD v4.0 (`APOTEKSYNC_AI_PRD_Selaras_v4.md`), Working Guide v4.0, Project Plan (docx), data asli apotek (`docs/Belanja Obat (1).xlsx`, `docs/Gen Z Punya (1).xlsx`).
**Peran penyusun:** Full-Stack. Perubahan schema/API setelah dokumen ini disepakati wajib: migration + update kontrak + pemberitahuan ke bidang terkait (Working Guide).

---

## 1. Ringkasan keputusan (terkunci)

| # | Keputusan |
|---|---|
| 1 | Scope dokumen: **analytics DS + kontrak AE**. Tabel Lanjutan (opname, usulan harga, kolom pembatalan, ambang stok) **di luar scope** sampai penugasan PRD. |
| 2 | DS menulis ke **skema `analytics`, satu database yang sama** (`apotek_sync`). |
| 3 | Trigger **minimal**: hanya `set_updated_at`. Konsistensi stok = transaksi service + integration test; analytics = job terjadwal DS (bukan trigger per-baris). |
| 4 | Deliverable fase ini = **satu dokumen kontrak** ini saja. |
| 5 | Penamaan: **English full (snake_case)** + **glossary EN↔ID** (bagian 2). |
| 6 | Dokumen memuat **alur data runtime** dan **urutan kerja tahap 0–6** (bagian 7). |
| 7 | Export CSV = **laporan harian per obat** (`tanggal,nama_obat,terjual,sisa_stok,pemasukan`) — pengganti pembukuan manual. |
| 8 | **Import data asli apotek**: stok awal + penjualan historis Mei–Des 2026 masuk database (`is_synthetic=false`). |
| 9 | **PPN 11% masuk `unit_cost` (HPP)**: `unit_cost = modal × 1.11`, agar margin aplikasi sama dengan hitungan apotek. |
| 10 | Urutan: **dokumen dulu → review → baru implementasi** (Fase 1–3, bagian 11). |

---

## 2. Konvensi penamaan + glossary

| Aspek | Aturan | Contoh |
|---|---|---|
| Nama tabel | snake_case, **jamak** | `medicine_forecasts`, `restock_recommendations` |
| Foreign key | `<entitas>_id` | `medicine_id`, `generated_by` |
| Waktu | `created_at` / `updated_at` / `generated_at` | `generated_at` = kapan baris ditulis oleh DS |
| Boolean | `is_*` | `is_assumption` |
| Metrik | istilah PRD §10 dipakai apa adanya | `revenue`, `cogs`, `gross_profit` |
| Skema | `analytics` = namespace milik DS | `analytics.monthly_sales_metrics` |

**Glossary EN ↔ ID (untuk diskusi tim & demo UMKM):**

| Kolom (EN) | Istilah (ID) | Definisi PRD §10 |
|---|---|---|
| `revenue` | omzet | Σ(qty × harga jual snapshot) transaksi selesai |
| `cogs` | HPP | Σ(qty × **modal batch termasuk PPN** terjual) transaksi selesai |
| `gross_profit` | laba kotor | omzet − HPP |
| `gross_margin` | margin | laba kotor / omzet (desimal 0–1) |
| `predicted_units` | jumlah prakiraan terjual | hasil model DS untuk `target_month` |
| `suggested_qty` | saran qty restock | rata-rata harian × (lead time + buffer) − stok tersedia |
| `available_stock` | stok tersedia | total stok obat saat ini |
| `lead_time` | waktu tempuh (PBF) | menunggu konfirmasi UMKM (belum ada) |
| `is_assumption` | bernilai asumsi | true bila parameter belum dikonfirmasi |

---

## 3. ERD saat ini (migration 001 + 002 — sudah berjalan)

```mermaid
erDiagram
    users ||--o{ audit_logs : "actor_id"
    users ||--o{ sales : "cashier_id"
    users ||--o{ goods_receipts : "received_by"
    users ||--o{ stock_movements : "actor_id"
    users ||--o{ price_history : "actor_id"
    users ||--|| idempotency_keys : "user_id"
    categories ||--o{ medicines : "category_id"
    suppliers ||--o{ goods_receipts : "supplier_id"
    medicines ||--o{ batches : "medicine_id"
    medicines ||--o{ goods_receipt_items : "medicine_id"
    medicines ||--o{ price_history : "medicine_id"
    medicines ||--o{ sale_items : "medicine_id"
    goods_receipts ||--o{ goods_receipt_items : "receipt_id"
    batches ||--o{ goods_receipt_items : "batch_id"
    batches ||--o{ stock_movements : "batch_id"
    batches ||--o{ sale_items : "batch_id"
    sales ||--o{ sale_items : "sale_id"
```

**Tabel:** `users`, `audit_logs`, `categories`, `suppliers`, `medicines`, `goods_receipts`, `goods_receipt_items`, `batches`, `stock_movements`, `price_history`, `sales`, `sale_items`, `idempotency_keys`.

**Catatan penting:**
- **Inti (FR-01..FR-06, FR-10, FR-15) sudah tercakup** — tidak ada gap tabel Inti.
- Indeks kunci: `idx_batches_medicine_fefo (medicine_id, expires_on, id)` (FEFO), `idx_sales_created_at`, `idx_stock_movements_ref (ref_type, ref_id)`.
- `sale_items` menyimpan `unit_price_snapshot` + `unit_cost_snapshot` (harga lama tidak mengubah transaksi lama).
- `sales.status` sudah mengenal `'dibatalkan'` (metadata pembatalan menyusul fitur Lanjutan).

---

## 4. ERD target (delta — yang akan ditambahkan)

### 4a. Skema `analytics` (ditulis `ds_writer`, dibaca Express)

```mermaid
flowchart LR
    subgraph ops [Tabel operasional - hanya dibaca DS via ds_reader]
        S[sales + sale_items]
        M[medicines]
        B[batches]
        SM[stock_movements]
    end
    subgraph ana [Skema analytics - ditulis DS, hanya dibaca Express]
        A1["monthly_sales_metrics"]
        A2["medicine_sales_monthly"]
        A3["medicine_forecasts"]
        A4["restock_recommendations"]
    end
    ops -. "SELECT (read-only)" .-> ana
    A1 --> E["GET /api/v1/insights/*<br/>(Express)"]
    A2 --> E
    A3 --> E
    A4 --> E
```

### 4b. Role database (least-privilege, PRD §13)

| Role | Hak | Dipakai |
|---|---|---|
| `ds_reader` | SELECT ke tabel operasional (`sales`, `sale_items`, `medicines`, `batches`, `stock_movements`, `categories`, `suppliers`, `goods_receipts`, `goods_receipt_items`, `price_history`) | DS (Python) |
| `ds_writer` | ALL pada skema `analytics` saja | DS (Python) |
| role aplikasi (existing) | INSERT/UPDATE operasional + **SELECT `analytics`** | Express |

### 4c. Trigger

- **Ada:** `set_updated_at` — `BEFORE UPDATE` di tabel ber-kolom `updated_at`: `users`, `suppliers`, `medicines`, `batches`.
- **Tidak ada** (lihat bagian 6): guard qty per-baris, audit via trigger, analytics via trigger.

---

## 5. Data dictionary skema `analytics`

Semua tabel: PK `id uuid DEFAULT gen_random_uuid()`, `generated_at timestamptz NOT NULL DEFAULT now()`.
Referensi `medicine_id` → `medicines(id) ON DELETE RESTRICT`. Uang: `numeric(14,2)` disajikan sebagai integer rupiah di API.

### 5a. `analytics.monthly_sales_metrics` — ringkasan bulanan (FR-10)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `month` | `date` | hari-1 bulan terkait (unik) |
| `revenue` | numeric(14,2) | omzet bulan itu |
| `cogs` | numeric(14,2) | HPP (**termasuk PPN 11%**) |
| `gross_profit` | numeric(14,2) | revenue − cogs |
| `gross_margin` | numeric(6,5) NULL | gross_profit / revenue; NULL bila revenue 0 |
| `transaction_count` | integer | jumlah transaksi selesai |
| `units_sold` | integer | Σ qty terjual |

### 5b. `analytics.medicine_sales_monthly` — bahan "laris" (FR-11)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `month` | date | bulan |
| `medicine_id` | uuid | FK `medicines` |
| `qty_sold` | integer | qty terjual bulan itu |
| `revenue` | numeric(14,2) | omzet obat bulan itu |

UNIQUE (`month`, `medicine_id`).

### 5c. `analytics.medicine_forecasts` — **obat laris bulan depan** (FR-11)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `target_month` | date | bulan yang diprakirakan |
| `medicine_id` | uuid | FK `medicines` |
| `predicted_qty` | integer | prakiraan qty terjual |
| `lower_bound` / `upper_bound` | integer | rentang (bila model menghasilkan) |
| `confidence` | numeric(4,3) | 0–1 |
| `model_version` | text | versi/konfigurasi model (FR-12: ≥2 konfigurasi dibandingkan) |

UNIQUE (`target_month`, `medicine_id`, `model_version`).

### 5d. `analytics.restock_recommendations` — **saran obat/restock** (FR-11)

| Kolom | Tipe | Keterangan |
|---|---|---|
| `medicine_id` | uuid | FK `medicines` |
| `avg_daily_sales_30d` | numeric(8,2) | rata-rata penjualan harian 30 hari |
| `available_stock` | integer | stok tersedia |
| `days_of_cover` | numeric(8,2) | stok / rata-rata harian |
| `suggested_qty` | integer | saran restock (PRD §10) |
| `is_assumption` | boolean | **true selama lead time/buffer belum dikonfirmasi** |
| `rule_version` | text | versi aturan perhitungan |

UNIQUE (`medicine_id`, `rule_version`).

### 5e. Mapping metrik ↔ kode

Perhitungan di `analytics` **wajib sama** dengan `backend/src/sales/repository.ts` (omzet/HPP dari snapshot) — diverifikasi integration test. Rupiah disajikan **bilangan bulat**; `grossMargin` desimal (`0.36`) atau `null`.

---

## 6. Kebijakan trigger

| Trigger | Keputusan | Pengganti / alasan |
|---|---|---|
| `set_updated_at` | **YA** | menghilangkan kewajiban app mengisi `updated_at` manual |
| Guard `qty_on_hand = SUM(qty_delta)` | **TIDAK** (row-level) | dijamin transaksi service; **diuji** sebagai skenario integration test (FR-05) + opsi job rekonsiliasi berkala |
| `audit_logs` via trigger | **TIDAK** | butuh konteks `actor`/`reason` dari request → tulis di service (FR-15) |
| Analytics via trigger INSERT sales | **TIDAK** | jalur kasir jangan dibebani; **DS menjalankan job terjadwal** (harian) menulis `analytics.*` |

---

## 7. Flow

### 7a. Alur data runtime (4 step)

```mermaid
flowchart TB
    subgraph S1 [Step 1 - Operasional: jalur kasir]
        K[Kasir POS] -->|"POST /sales + Idempotency-Key"| EX[Express]
        EX -->|"1 transaksi DB atomik (FEFO)"| PG[(sales, sale_items,<br/>batches, stock_movements)]
    end
    subgraph S2 [Step 2 - DS: ETL terjadwal]
        PG -.->|"ds_reader SELECT"| PY[Python: clean + EDA + model]
        PY -->|"ds_writer tulis"| AN[(analytics 4 tabel)]
    end
    subgraph S3 [Step 3 - Dashboard owner]
        FE[FE Owner] -->|"GET /insights/*"| EX
        EX -.->|"baca"| AN
    end
    subgraph S4 [Step 4 - Asisten AI]
        FE2[FE Chat] -->|"POST /ai/chat (JWT)"| EX
        EX -->|service token| FA[FastAPI AE<br/>classifier intent]
        FA -->|"GET /sales/summary,<br/>/inventory/stock, /insights/*"| EX
        EX -.-> PG
        FA -->|payload JSON| LLM[LLM proprietary]
        LLM -->|"angka HANYA dari payload"| FA
        FA -->|jawaban grounded| FE2
    end
```

**Kunci desain:** dashboard owner, classifier AE, dan LLM semuanya memanggil **endpoint Express yang sama** → angka di dashboard dan jawaban asisten tidak pernah berbeda.

### 7b. Urutan kerja antar bidang (tahap 0–6)

| Tahap | Kegiatan | Bidang | Dependensi |
|---|---|---|---|
| **0** | Dokumen ERD + kontrak v1 (ini) | FS | — |
| **1** | Review kontrak: DS setuju skema `analytics`, AE setuju format `/ai/chat` + taxonomy; open decisions ditutup | FS+DS+AE | Tahap 0 |
| **2a** | Migration 003: skema `analytics` + trigger + role `ds_reader`/`ds_writer`; notice DS & AE | FS | Tahap 1 |
| **2b** | *(paralel)* DS lanjut cleaning/EDA/model di tabel operasional | DS | **Tahap 1 saja** |
| **3a** | Express: `GET /insights/*` + `GET /export/pembukuan.csv` + integration test | FS | Tahap 2a |
| **3b** | *(paralel)* DS mulai **tulis** ke `analytics.*` + dokumentasi temuan/asumsi (FR-11) | DS | Tahap 2a |
| **4a** | Express: `POST /ai/chat` (auth + payload builder + proxy FastAPI) | FS* | Tahap 3a |
| **4b** | *(paralel)* AE: classifier 2 konfigurasi (FR-12) → routing intent → LLM grounded (FR-13) | AE | Tahap 1 (kontrak) + 3a (endpoint live) |
| **5** | **Integrasi end-to-end**: penerimaan → penjualan → stok → dashboard/insight → asisten AI; uji konsistensi angka lintas fitur | semua | 3a+3b+4b |
| **6** | Demo UMKM + dokumentasi + retest | semua | Tahap 5 |

\* 4a bisa dikerjakan AE — open decision (bagian 10). Endpoint dirancang `available:false`/`service_unavailable` agar AE **bisa mulai integrasi dengan data dummy** sebelum DS mengisi data — bottleneck kritis hanya **Tahap 3a**.

---

## 8. Kontrak API JSON

### 8a. Konvensi

- Prefix `/api/v1`; auth `Authorization: Bearer <JWT>` (kecuali `/health`, `/ready`).
- Uang: **bilangan bulat rupiah**. Margin: desimal 0–1 atau `null`. Tanggal: `YYYY-MM-DD`; timestamp ISO UTC.
- Pagination: `{ "items": [...], "page": n, "limit": n, "total": n }`.
- Error (format aktual `errors/api-error-handler.ts`): `{ "error": { "code", "message", "details"? } }` — kode: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `INTERNAL_ERROR`.
- Jejak data: `isSynthetic` / `dataSource` / `generatedAt` selalu ada (transparansi data sintetis, PRD §11).

### 8b. Endpoint yang SUDAH ada (dipakai FE sekarang; sumber angka untuk AE)

| Method + Path | Role | Catatan |
|---|---|---|
| `POST /auth/login`, `GET /auth/me` | semua | JWT |
| `GET /health`, `GET /ready` | publik | |
| `GET/POST/PATCH /categories` | GET: semua · tulis: pemilik+admin | |
| `GET/POST/PATCH /suppliers` | pemilik+admin | |
| `GET/POST/PATCH /medicines` | GET: semua · tulis: pemilik+admin | |
| `GET /medicines/:id/price-history` | pemilik+admin | |
| `GET /inventory/stock` | pemilik+admin | |
| `POST /receipts` | pemilik+admin | penerimaan per batch |
| `GET /expiry?withinDays=` | pemilik+admin | |
| `POST /sales`, `POST /sales/validate` | **kasir saja** | + header `Idempotency-Key` |
| `GET /sales` | semua (kasir hanya miliknya) | |
| `GET /sales/:id` | semua (kasir hanya miliknya) | |
| `GET /sales/summary?from&to` | **pemilik saja** | |
| `GET /sales/stock-movements` | pemilik+admin | |

Contoh `GET /sales/summary` (bentuk resmi):

```json
{
  "from": "2026-11-01", "to": "2026-11-30", "currency": "IDR",
  "transactionCount": 120, "unitsSold": 340,
  "dataSource": "synthetic",
  "revenue": 1250000, "cogs": 800000, "grossProfit": 450000, "grossMargin": 0.36,
  "monthlyBreakdown": [
    { "month": "2026-11", "transactionCount": 120, "unitsSold": 340,
      "revenue": 1250000, "cogs": 800000, "grossProfit": 450000, "grossMargin": 0.36 }
  ]
}
```

Contoh `GET /inventory/stock` (item):

```json
{
  "medicineId": "…", "categoryName": "Umum", "medicineName": "Paracetamol 500mg",
  "unit": "papan", "isActive": true, "isSynthetic": false, "stockTotal": 30,
  "batches": [
    { "id": "…", "batchNumber": "AWAL-2026", "qtyOnHand": 30,
      "expiresOn": "2028-12-31", "isExpired": false, "isSynthetic": false }
  ]
}
```

### 8c. Endpoint BARU — hasil DS (role: pemilik+admin)

Pola seragam: **`available:false`** saat `analytics` belum terisi (FE tidak error; AE membalas `empty_data`).

**`GET /insights/top-selling?month=YYYY-MM&limit=10`**

```json
{
  "available": true, "month": "2026-12",
  "generatedAt": "2026-12-08T02:00:00.000Z",
  "items": [
    { "medicineId": "…", "medicineName": "Paracetamol 500mg", "categoryName": "Umum",
      "unitsSold": 80, "revenue": 400000, "shareOfRevenue": 0.18 }
  ]
}
```

**`GET /insights/forecast?month=YYYY-MM`**

```json
{
  "available": true, "targetMonth": "2027-01",
  "generatedAt": "2026-12-08T02:00:00.000Z",
  "modelVersion": "v1", "confidence": 0.72,
  "disclaimer": "Proyeksi berbasis data historis, bukan kepastian.",
  "items": [
    { "medicineId": "…", "medicineName": "Paracetamol 500mg",
      "unitsSoldLastMonth": 120, "predictedUnits": 130,
      "lowerBound": 100, "upperBound": 160 }
  ]
}
```

**`GET /insights/restock-recommendations`**

```json
{
  "available": true, "generatedAt": "2026-12-08T02:00:00.000Z",
  "leadTimeDays": null,
  "leadTimeAssumption": "menunggu konfirmasi UMKM",
  "items": [
    { "medicineId": "…", "medicineName": "Paracetamol 500mg",
      "avgDailySales30d": 4.2, "availableStock": 30, "daysOfCover": 7.1,
      "suggestedQty": 60, "isAssumption": true,
      "reason": "stok < rata-rata harian x buffer 14 hari" }
  ]
}
```

Belum ada data:

```json
{ "available": false, "generatedAt": null, "items": [] }
```

### 8d. Export CSV — pengganti pembukuan manual (role: pemilik+admin)

**`GET /export/pembukuan.csv?from=YYYY-MM-DD&to=YYYY-MM-DD`**

- `Content-Type: text/csv; charset=utf-8`
- `Content-Disposition: attachment; filename="pembukuan-<from>_<to>.csv"`
- Encoding **UTF-8 tanpa BOM**, delimiter koma, baris **CRLF**, angka rupiah polos (tanpa pemisah ribuan).
- **Template (baris header tetap, persis):**

```csv
tanggal,nama_obat,terjual,sisa_stok,pemasukan
```

- **Isi:** satu baris per (tanggal, obat) yang **terjual > 0** pada rentang `from`–`to`.
  - `tanggal` = `YYYY-MM-DD` (tanggal transaksi, Asia/Jakarta — lihat keputusan timezone di Fase 1)
  - `nama_obat` = `medicines.name`
  - `terjual` = total qty obat pada tanggal itu
  - `sisa_stok` = total stok obat **setelah** seluruh transaksi tanggal itu (dihitung dari `stock_movements` ≤ akhir tanggal)
  - `pemasukan` = `terjual × harga jual` (integer rupiah)
- Periode tanpa data: **200 + baris header saja**.
- Bila kolom `timezone` backend belum `Asia/Jakarta`, tanggal ditentukan `created_at::date` pada zona backend dan hal ini **dicatat sebagai open decision**.

### 8e. `POST /ai/chat` — kontrak sisi Express untuk AE

Request: `{ "question": "Stok Paracetamol berapa?" }` (JWT FE).

Sukses:

```json
{
  "status": "ok", "intent": "stok", "confidence": 0.91,
  "answer": "Stok Paracetamol 500mg saat ini 30 papan…",
  "sources": [
    { "endpoint": "/api/v1/inventory/stock", "asOf": "2026-12-08T07:15:00.000Z" },
    { "endpoint": "/api/v1/insights/forecast", "asOf": "2026-12-08T02:00:00.000Z" }
  ]
}
```

Gagal sopan (FR-13 — **tanpa angka karangan**):

```json
{ "status": "low_confidence", "confidence": 0.41, "message": "Maksudnya ingin cek stok atau riwayat penjualan?" }
{ "status": "out_of_scope", "message": "Maaf, saya hanya bisa menjawab seputar stok dan penjualan apotek." }
{ "status": "empty_data", "message": "Belum ada data penjualan pada periode itu." }
{ "status": "timeout", "message": "Layanan analisis sedang sibuk, coba lagi sebentar." }
{ "status": "service_unavailable", "message": "Layanan asisten AI belum terpasang." }
```

**Peta intent → endpoint** (bahan router AE):

| Intent | Endpoint |
|---|---|
| `penjualan` / `omzet` / `laba` | `GET /sales/summary?from&to` |
| `stok` / `batch` | `GET /inventory/stock` |
| `expiry` / `kedaluwarsa` | `GET /expiry?withinDays=30` |
| `obat_laris` / `terlaris` | `GET /insights/top-selling?month` |
| `prakiraan` / `bulan_depan` | `GET /insights/forecast?month` |
| `restock` / `stok_habis` | `GET /insights/restock-recommendations` |
| lainnya / klinis (diagnosa, dosis) | `out_of_scope` |

**Auth AE → Express:** header `X-Service-Token` cocok dengan env `SERVICE_API_TOKEN` (usulan; keputusan akhir di Tahap 1). Role yang boleh `/ai/chat`: semua role terautentikasi sementara — **open decision** (kemungkinan pemilik saja karena jawaban memuat laba).

### 8f. Input DS — kontrak **data** (bukan API)

DS membaca langsung via `ds_reader`: `sales`, `sale_items`, `medicines`, `batches`, `stock_movements`, `categories`, `suppliers`, `goods_receipts`, `goods_receipt_items`, `price_history`. Kolom penting: snapshot harga/modal di `sale_items`, `batches.expires_on` + `qty_on_hand`, `sales.status`/`created_at`. **DS tidak memanggil API untuk membaca data operasional.**

---

## 9. Pemetaan data asli apotek → skema + rencana import

### 9a. `Gen Z Punya (1).xlsx` (pembukuan manual — 11 sheet)

| Sheet | Baris | Isi | Peta |
|---|---|---|---|
| Stock | 458 | nama, stok box+satuan, isi/box, **harga modal**, PPN 11%, margin 30&50%, **harga jual** | `medicines` (name, unit=satuan jual, selling_price) + `batches` (qty_on_hand, unit_cost) |
| Price List Obat | 402 | harga jual | seed/cross-check `selling_price` |
| Mei…Desember | ~700–900/sheet | **harian per obat: Stok Awal, T1–T4 (transfer), per tanggal: Terjual, Sisa Stok, Pemasukan** | `sales` + `sale_items` + `stock_movements` (historis) |
| Template | kosong | template bulanan | acuan format CSV (bagian 8d) |

### 9b. `Belanja Obat (1).xlsx` (perencanaan pembelian — 5 sheet)

| Sheet | Baris | Isi | Peta |
|---|---|---|---|
| Tambahan stok dan jenis | 776 | master stok + jumlah pesanan + **PBF** (GSM, BSP, …) | `suppliers` + `medicines` |
| Tambahan Jenis | 217 | subset + `Nama Pesanan` (nama pabrik) | referensi dedup |
| Perencanaan | 164 | PBF, obat, jumlah, satuan, harga, total | referensi order |
| Orderan Fix (11-06-26) | 1364 | order final + PPN 11% + margin + harga jual | `goods_receipts`/`goods_receipt_items` (bila diimpor) |

### 9c. 6 catatan keputusan (dari analisis data)

1. **Kategori tidak ada** → sementara semua obat masuk kategori default **`Umum`** (open decision: "arti kategori otomatis", PRD §12).
2. **Nomor batch & expiry tidak ada** → batch inisial **`AWAL-2026`**, `expires_on` asumsi (usulan **+2 tahun dari tanggal import**, dicatat di laporan import sebagai asumsi).
3. **Konversi box→papan/pcs** (`isi perbox`) → skema hanya 1 `unit` → simpan pada **satuan jual**; box hanya catatan pembelian.
4. **PPN 11%** → `unit_cost = Math.round(modal_saat_itu × 1.11)` (keputusan #9) — margin aplikasi = margin Excel apotek.
5. **Nama obat tidak seragam** (`Nama Obat` vs `Nama Pesanan`) → normalisasi: trim + lower + rapatkan spasi; baris tanpa pasangan masuk **laporan `unmatched`** untuk review manual.
6. **Transfer T1–T4** → `stock_movements.movement_type = 'penerimaan'` dengan `reason = "transfer masuk (data historis)"`.

### 9d. Rencana import (skrip sekali-jalan `database/import-apotek.mjs`)

Urutan per obat (satu transaksi DB per obat, idempoten via `idempotency_key = "import:<sheet>:<tanggal>:<obat>"`):

1. `suppliers` dari daftar PBF (INSERT … ON CONFLICT DO NOTHING).
2. `categories`: `Umum` (ON CONFLICT DO NOTHING).
3. `medicines` dari sheet **Stock** (ON CONFLICT by normalized name DO UPDATE harga bila berubah → `price_history` dicatat).
4. `batches`: qty = **Stok Awal sheet Mei 2026**, `batch_number = AWAL-2026`, `unit_cost` = modal×1.11, `expires_on` asumsi.
5. Untuk tiap hari Mei–Des: `sales` (backdated `created_at`, `cashier_id` = owner, `invoice_no = IMP-<yyyymmdd>-<n>`) + `sale_items` (snapshot `Harga Obat` bulan itu, snapshot cost) + `stock_movements` `penjualan`; transfer `T` → movement `penerimaan`.
6. **Validasi akhir:** stok sistem (SUM qty batch) **wajib =** stok akhir sheet Desember per obat; selisih → dicetak di laporan import dan **harus nol** sebelum dianggap sukses (atau baris masuk `unmatched` + alasan).
7. Laporan import: dibuat/diupdate/skip/unmatched + total baris per sheet.

**Data historis `is_synthetic = false`** (data asli, PRD §11 — asal: file dari pihak apotek). Sisa data sintetis existing tetap berlabel.

---

## 10. Audit CRUD/auth-role + keputusan terbuka

### 10a. Matriks role (aktual, teruji 40 test PASS)

| Endpoint | pemilik | admin | kasir | Uji 403 |
|---|---|---|---|---|
| `POST /sales`, `/sales/validate` | ✗ | ✗ | ✓ | sales.test.ts:129,305,433 |
| `GET /sales/summary` | ✓ | ✗ | ✗ | sales.test.ts:231 |
| `GET /sales/stock-movements` | ✓ | ✓ | ✗ | — |
| `GET /sales`, `GET /sales/:id` | ✓ | ✓ | ✓ (hanya miliknya) | — |
| `POST/PATCH` categories, suppliers, medicines | ✓ | ✓ | ✗ | inventory.test.ts:148,244,336,362 |
| `POST /receipts`, `GET /inventory/stock`, `GET /expiry` | ✓ | ✓ | ✗ | inventory.test.ts:148,336,362 |
| `GET /medicines`, `GET /categories` | ✓ | ✓ | ✓ | — |
| `GET /suppliers`, price-history | ✓ | ✓ | ✗ | inventory.test.ts:244 |
| middleware `authenticate`+`requireRoles` | — | — | — | auth.test.ts:149 (403) |

### 10b. Gap minor (tidak memblokir; kandidat Tahap 1–2)

1. **DELETE tidak ada** di mana pun — medicines/suppliers pakai soft-delete `is_active`; **`categories` tidak punya `is_active`** (tidak bisa dinonaktifkan). Usul: tambah `is_active` ke `categories` bila dianggap perlu (butuh migration + notice).
2. **`GET /receipts`** (riwayat penerimaan) belum ada — riwayat pergerakan sudah tercakup `GET /sales/stock-movements`.
3. **Timezone backend** belum dipastikan `Asia/Jakarta` (mempengaruhi tanggal export/harian).

### 10c. Keputusan terbuka untuk tim

| # | Keputusan | Untuk siapa |
|---|---|---|
| 1 | Arti/aturan kategori otomatis (default `Umum`?) | Ka Ilham / tim |
| 2 | `is_active` kategori + perlukah DELETE | FS + review PRD |
| 3 | Frekuensi & pelaksana job ETL `analytics` (harian? DS jalankan manual/cron) | DS |
| 4 | Siapa implement `POST /ai/chat` (FS atau AE) | tim |
| 5 | Mekanisme service token `X-Service-Token` (usulan env `SERVICE_API_TOKEN`) | FS + AE |
| 6 | Role yang boleh `/ai/chat` (semua vs pemilik saja — matriks hak akses asisten AI) | Ka Ilham |
| 7 | Expiry asumsi batch awal (+2 tahun?) & lead time PBF, margin target, ambang stok | UMKM / Ka Ilham |
| 8 | Import: invoice prefix `IMP-*` dkk. diterima sebagai catatan audit | tim |

---

## 11. Langkah eksekusi SETELAH dokumen disetujui (belum dikerjakan)

| Fase | Isi | Verifikasi |
|---|---|---|
| **1** | Migration 003: skema `analytics` (4 tabel, bagian 5) + trigger `set_updated_at` (bagian 6) + role `ds_reader`/`ds_writer` + grant; **Fase 1b:** skrip `database/import-apotek.mjs` (bagian 9d) | migration up/down; `npm test`; stok hasil import = stok Desember |
| **2** | `GET /insights/*` (3 endpoint, bagian 8c) + `GET /export/pembukuan.csv` (8d) + integration test (role 403, format CSV persis 8d, `available:false`) | `typecheck` + `lint` + `test` + `build` |
| **3** | `POST /ai/chat` skeleton (8e; FastAPI mati → `service_unavailable`) + **notice ke DS & AE** (kontrak + migration + pemberitahuan) + sinkron README | test jalur chat; semua test hijau |

**Aturan setelah dokumen disetujui (Working Guide):** setiap perubahan schema/API = migration + update dokumen kontrak (versi naik) + test + pemberitahuan ke bidang terkait.
