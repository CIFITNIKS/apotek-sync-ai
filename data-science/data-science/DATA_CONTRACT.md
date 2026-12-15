# Kontrak Data — Data Science ↔ Full-stack & Gen AI

> **Status: DRAF untuk disepakati (versi 2).** Versi ini menggantikan kontrak lama. Semua keluaran DS sekarang memakai
> **satu amplop JSON yang sama**, sesuai usulan tim. Setelah dibahas, isi tabel persetujuan di bawah, lalu simpan bukti
> (notulen/screenshot chat) di `docs/` repo tim.

| Pihak | Nama | Disetujui (✓/✗) | Tanggal | Catatan |
|---|---|---|---|---|
| Data Science | Aufa, Aurel | | | |
| Full-stack | Faishal, Muh Aimar | | | |
| Gen AI | Abid, Arvin | | | |

## 1. Prinsip umum
- **Sumber kebenaran angka operasional** (stok live, transaksi) adalah **database aplikasi** milik backend. Keluaran DS
  adalah *hasil analisis & prediksi* dari data historis Excel apotek (snapshot).
- **Bentuk keluaran:**
  - **Dokumentasi**: notebook, CSV data bersih (`data/processed/`), `DATA_DICTIONARY.md`.
  - **Integrasi**: JSON dengan amplop standar (bagian 2), disajikan lewat API FastAPI (bagian 4) atau dibaca langsung dari folder `exports/`.
- **Pembaruan**: setiap ada Excel/ekspor transaksi baru → `POST /api/v1/ds/refresh` atau `python src/pipeline.py`.
  Rencana: mingguan.

## 2. Amplop JSON standar
Semua file/endpoint analisis memakai bentuk ini:
```json
{
  "analysis_type": "top_selling_products",
  "period": "2026-11",
  "products": [ { "name": "Komix Jeruk Nipis 7 ml", "quantity_sold": 74 } ],
  "data_source": "operational"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `analysis_type` | string | Salah satu dari: `top_selling_products`, `sales_trend`, `stock_movement`, `procurement_recommendation`, `business_summary`, `product_catalog` |
| `period` | string | `YYYY-MM` untuk satu bulan, `YYYY-MM/YYYY-MM` untuk rentang |
| `data_source` | string | `operational` = data primer apotek · `synthetic` = data dummy · `public` = data publik. **Data non-primer wajib diberi label ini** |
| `count` | integer | *(hanya di API, saat difilter)* jumlah item yang cocok sebelum `limit` |

**Konvensi:** key dalam bahasa Inggris `snake_case` · tanggal `YYYY-MM-DD` · uang dalam Rupiah (integer, tanpa pemisah ribuan)
· stok & jumlah dalam satuan jual · nama obat memakai **penulisan baku** (Kapital Tiap Kata, ukuran `60 ml`, isi kemasan `(isi 100)`).

## 3. Isi tiap `analysis_type`

### 3.1 `top_selling_products` — produk terlaris per bulan
File: `exports/top_selling_products.json` (array, 1 objek per bulan) · Endpoint: `GET /api/v1/ds/top-selling-products`

| Field di `products[]` | Tipe | Arti |
|---|---|---|
| `name` | string | Nama obat |
| `category` | string | Kelompok produk (bentuk sediaan; **bukan** golongan obat) |
| `quantity_sold` | integer | Unit terjual di bulan itu |
| `revenue` | integer | Omzet dari obat itu (Rp) |

### 3.2 `sales_trend` — tren penjualan
File: `exports/sales_trend.json` · Endpoint: `GET /api/v1/ds/sales-trend`

| Field | Tipe | Arti |
|---|---|---|
| `granularity`, `week_ends_on` | string | `weekly`, minggu berakhir hari `Monday` |
| `points[]` | array | `{date, revenue, quantity_sold}` per minggu |
| `monthly[]` | array | `{period, revenue, growth_pct}` per bulan |
| `busiest_day` | string | Hari dengan rata-rata omzet tertinggi |
| `avg_revenue_by_day` | object | Rata-rata omzet per hari (Senin–Minggu) |

### 3.3 `stock_movement` — pergerakan stok
File: `exports/stock_movement.json` · Endpoint: `GET /api/v1/ds/stock-movement?movement_class=&category=&q=&limit=&offset=`

| Field | Tipe | Arti |
|---|---|---|
| `as_of` | string | Tanggal data stok |
| `method` | object | Metode: `movement_class` dari KMeans, `prob_sold_next_4w` dari model klasifikasi |
| `summary[]` | array | `{movement_class, products, stock_value}` |
| `products[].current_stock` | integer/null | Stok tercatat (null jika obat tidak tercatat di sheet terakhir) |
| `products[].days_since_last_sale` | integer/null | Hari sejak terakhir terjual (null = belum pernah) |
| `products[].movement_class` | string | `fast` · `medium` · `slow` · `dead` |
| `products[].prob_sold_next_4w` | number | Peluang terjual ≥1 unit dalam 4 minggu ke depan (0–1) |

### 3.4 `procurement_recommendation` — rekomendasi SP
File: `exports/procurement_recommendation.json` · Endpoint: `GET /api/v1/ds/procurement-recommendation?status=&category=&q=`

| Field | Tipe | Arti |
|---|---|---|
| `forecast_window` | object | `{start, end}` periode prediksi (4 minggu) |
| `model`, `model_wape_pct` | string, number | Metode terpilih & error-nya di data uji |
| `safety_stock_pct` | integer | Stok pengaman yang ditambahkan ke jumlah pesan (%) |
| `products[].forecast_qty_4w` | number | Prediksi unit terjual 4 minggu |
| `products[].days_until_stockout` | number/null | Perkiraan hari sampai stok habis |
| `products[].recommended_order_qty` | integer | Saran jumlah pesan (satuan jual) |
| `products[].status` | string | `order_now` (habis ≤ 7 hari) · `next_po` (habis ≤ 4 minggu, masuk SP berikutnya) · `check_data` (stok tercatat negatif, perlu opname). Obat berstatus `ok` tidak dimasukkan |

### 3.5 `business_summary` & `product_catalog` — untuk AI Service
| Data | File / Endpoint | Isi |
|---|---|---|
| Ringkasan bisnis | `exports/business_summary.json` · `GET /api/v1/ds/business-summary` | `kpi_monthly[]`, `top_products[]`, `key_findings[]`, `assistant_rules[]` |
| Katalog produk (RAG) | `exports/product_catalog.jsonl` (1 dokumen per baris) · `GET /api/v1/ds/product-catalog?q=&category=` · `GET /api/v1/ds/product-catalog/{id}` | `id` (= `nama_key`), `name`, `category`, `unit`, `price`, `total_sold`, `stock_snapshot`, `movement_class`, `prob_sold_next_4w`, `procurement_status`, **`text`** (kalimat siap di-*embed*) |

**Aturan untuk asisten AI:**
- Angka (stok, harga, omzet) **wajib** diambil dari payload di atas atau dari API backend. Jika data kosong, jawab "data belum tersedia", jangan menebak.
- Stok live diambil dari API backend, bukan dari `stock_snapshot`.
- `category` adalah kelompok produk, **bukan** golongan obat. Asisten tidak memberi saran dosis atau terapi.

**Data dummy/publik:** tidak ada data dummy di keluaran DS. Jika tim Gen AI membuat data sintetis (mis. contoh pertanyaan
pelanggan untuk klasifikasi intent), data itu wajib memakai `data_source: "synthetic"`, cara pembuatannya ditulis di README
tim Gen AI, dan tidak dicampur dengan data primer.

## 4. API untuk backend Express
Layanan: FastAPI (`uvicorn api.main:app`), dokumentasi interaktif di `/docs`. **Backend yang memanggil, bukan frontend.**

| Endpoint | Method | Keterangan |
|---|---|---|
| `/api/v1/ds/health` | GET | Status layanan & tanggal data terakhir |
| `/api/v1/ds/meta` | GET | Periode data, model terpilih, hasil cek konsistensi & kecocokan dengan rekap pemilik |
| `/api/v1/ds/top-selling-products?period=YYYY-MM\|all&category=&limit=` | GET | Q1 |
| `/api/v1/ds/sales-trend` | GET | Q2 |
| `/api/v1/ds/stock-movement?movement_class=&category=&q=&limit=&offset=` | GET | Q3 |
| `/api/v1/ds/procurement-recommendation?status=&category=&q=&limit=&offset=` | GET | Q4 |
| `/api/v1/ds/business-summary` | GET | Untuk AI Service |
| `/api/v1/ds/product-catalog?q=&category=&limit=&offset=` | GET | Untuk AI Service (RAG) |
| `/api/v1/ds/product-catalog/{id}` | GET | Satu produk |
| `/api/v1/ds/refresh` | POST multipart (`sales`, `belanja` opsional) | Unggah Excel baru → pipeline dijalankan ulang. Jika env `DS_API_KEY` diisi, wajib header `X-API-Key` |

Parameter filter boleh berisi beberapa nilai dipisah koma, mis. `status=order_now,next_po`.

**Kode error:** `400` (file bukan .xlsx) · `401` (API key salah) · `404` (periode/produk tidak ada) · `422` (format Excel tidak
dikenali / data tidak konsisten) · `503` (data belum dibuat). Body: `{"detail": "<pesan untuk pengguna>"}`.

**Dasbor Streamlit** di-embed di halaman Owner:
`<iframe src="https://<nama-app>.streamlit.app/?embed=true" style="width:100%;height:1400px;border:0"></iframe>`

## 5. Data yang diminta dari Full-stack ke DS (setelah aplikasi berjalan)
Ekspor tabel transaksi (`tanggal_waktu, nama_key, qty, harga, user_role`), penerimaan barang
(`tanggal, pbf, nama_key, qty, harga_modal, batch, expiry_date`), dan riwayat perubahan harga. Dengan data ini DS bisa
menambah analisis kedaluwarsa (belum bisa dari Excel) dan melatih ulang model dengan data yang lebih rinci.

## 6. Perubahan dari versi 1
- Semua keluaran memakai amplop `analysis_type` / `period` / `data_source` (versi 1 memakai field bahasa Indonesia tanpa amplop).
- Endpoint `/restock`, `/kpi-bulanan`, `/top-produk`, `/omzet-harian` diganti endpoint per `analysis_type`.
- Ditambah `stock_movement` (clustering + classification), `product_catalog` (RAG), dan `business_summary`.
- Nama obat memakai penulisan baku, satu obat = satu `nama_key`.
