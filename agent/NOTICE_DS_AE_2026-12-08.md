# Notice DS & AE - Kontrak, Migration, dan Endpoint Siap

Tanggal: 8 Des 2026
Dari: Tim Backend (FS)
Untuk: Tim Data Science (DS), Tim AI Engineering (AE)

## Ringkasan

Kontrak lintas tim sudah terkunci di [`APOTEKSYNC_ERD_KONTRAK_v1.md`](./APOTEKSYNC_ERD_KONTRAK_v1.md)
dan backend sudah mengimplementasikan bagian yang menjadi tanggung jawab FS (Fase 1-3).
Bagian DS (isi analytics) dan AE (FastAPI + classifier) berikutnya.

## Untuk DS

1. **Kontrak data**: baca §8f - DS membaca langsung via role `ds_reader`, bukan lewat API.
   Tabel yang boleh diakses: `sales`, `sale_items`, `medicines`, `batches`, `stock_movements`,
   `categories`, `suppliers`, `goods_receipts`, `goods_receipt_items`, `price_history`.
2. **Migration 003 sudah dijalankan** di database `apotek_sync`:
   - Skema `analytics` berisi 4 tabel: `daily_sales_agg`, `sales_forecast`,
     `restock_suggestion`, `audit_log` (lihat §6 kontrak untuk detail kolom).
   - Trigger `set_updated_at` aktif di `users`, `suppliers`, `medicines`, `batches`.
   - Role `ds_reader` (SELECT) dan `ds_writer` (INSERT/UPDATE pada skema `analytics`) sudah dibuat.
3. **Data operasional asli sudah masuk**: 770 obat/batch, 189 penjualan (3.539 item),
   4.672 stock movement, periode Mei-Desember 2026, berlabel `is_synthetic=false`.
   PPN 11% sudah masuk `unit_cost` (HPP), jadi margin di aplikasi = margin Excel apotek.
4. **Endpoint yang membaca hasil kerja DS** sudah aktif dan diuji:
   - `GET /api/v1/insights/top-selling?month=YYYY-MM&limit=10`
   - `GET /api/v1/insights/forecast?month=YYYY-MM`
   - `GET /api/v1/insights/restock-recommendations`
   - `GET /api/v1/export/pembukuan.csv?from=YYYY-MM-DD&to=YYYY-MM-DD`
   Saat tabel `analytics` masih kosong, ketiganya menjawab `{"available": false}` -
   ini **bukan error**; setelah DS menjadwalkan job dan mengisi tabel, respons berubah
   otomatis tanpa perubahan kode.
5. **Job terjadwal DS** adalah satu-satunya penulis `analytics` (keputusan #3). Jangan
   menambah trigger per-baris.

## Untuk AE

1. **`POST /api/v1/ai/chat` sudah aktif** dengan format persis §8e kontrak:
   - Request: JWT semua role + body `{"question": "..."}`.
   - Express akan mengirim POST ke `AI_SERVICE_URL` (env, default kosong) dengan header
     `X-Service-Token: $SERVICE_API_TOKEN` dan body
     `{"question", "userId", "userRole", "locale": "id"}`.
   - FastAPI AE wajib membalas JSON sesuai taxonomy kontrak:
     `ok` (dengan `intent`, `confidence`, `answer`, `sources`), `low_confidence`,
     `out_of_scope`, `empty_data`.
   - Saat FastAPI belum terpasang/mati, Express menjawab sendiri
     `503 {"status":"service_unavailable"}`; timeout 15 detik → `504 {"status":"timeout"}`.
2. **Peta intent -> endpoint** (§8e) adalah bahan router AE; angka harus diambil dari
   endpoint tersebut, bukan dari LLM.
3. **Open decision yang menunggu AE**: mekanisme final `X-Service-Token` (saat ini env
   `SERVICE_API_TOKEN` dibaca Express) dan apakah `/ai/chat` dibatasi pemilik saja
   (saat ini semua role terautentikasi diizinkan).

## Pemeriksaan terakhir (8 Des 2026)

- `npm run typecheck` PASS, `npm run lint` PASS, `npm test` 55/55 PASS, `npm run build` PASS.
- Smoke test live: insights 3 endpoint `available:false` untuk owner; export CSV 655 baris
  data November dengan header kontrak dan tanpa BOM; `/ai/chat` 401/400/503 sesuai kasus;
  kasir menerima 403 pada insights/export.

## Yang belum (di luar backend)

- Isi tabel `analytics` oleh job DS.
- FastAPI AE + classifier intent + integrasi LLM.
- Frontend chat (FE tinggal memanggil `/ai/chat` dengan JWT yang sama).
