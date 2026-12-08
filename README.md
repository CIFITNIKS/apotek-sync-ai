# ApotekSync AI

ApotekSync AI adalah aplikasi web operasional untuk Apotek Gen Z yang direncanakan oleh tim
capstone Asah 2026 **A26-CS239**. Tujuan utamanya adalah membantu pencatatan penjualan dan
penerimaan, menjaga stok per batch, memantau kedaluwarsa, serta menyediakan laporan operasional.
Project Plan yang disetujui menjadi acuan scope, jadwal, dan PIC; PRD v4.0 menjelaskan kebutuhan
dan kriteria penerimaan.

## Alur produk

1. Pemilik/Admin mengelola kategori, pemasok, dan master obat.
2. Admin mencatat penerimaan berdasarkan faktur, batch, jumlah, harga modal, dan tanggal
   kedaluwarsa.
3. Kasir membuat penjualan; backend memeriksa harga dan stok, memilih batch FEFO, lalu menyimpan
   transaksi dan pergerakan stok secara atomik.
4. Pemilik/Admin memantau expiry, riwayat stok/harga, laporan, dan insight.
5. Layanan Data Science dan asisten AI direncanakan menggunakan data operasional melalui API yang
   berizin. AI tidak boleh menjadi sumber angka operasional atau memberikan diagnosis, terapi, atau
   dosis.

## Status implementasi

Backend dasar sudah mencakup autentikasi dan role, katalog obat, pemasok/kategori, penerimaan batch,
expiry, transaksi FEFO dengan idempotency, serta riwayat stok dan harga. Migration schema saat ini
adalah **kontrak sementara untuk development dan pengujian sintetis**; Aimar/tim perlu meninjau
nama field, aturan penerimaan, serta keputusan invoice/expiry sebelum kontrak dipakai bersama atau
production. API juga menyediakan ringkasan stok per obat/batch serta ringkasan penjualan per periode
khusus Owner; dashboard UI dan integrasi insight tetap belum tersedia.

Frontend minimum untuk login, pencarian master obat, validasi/penjualan kasir, penerimaan batch,
expiry, dan perubahan/riwayat harga sudah terhubung ke backend. Analisis Data Science, model dan
layanan Gen AI, dashboard insight, deployment demo, dan integrasi end-to-end seluruh produk belum
diimplementasikan. Karena itu repository belum merepresentasikan MVP seluruh tim yang selesai.

## Teknologi

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: Node.js, TypeScript, Express, Joi, PostgreSQL, JWT, bcrypt.
- Database: PostgreSQL melalui Docker Compose; schema menggunakan migration versioned.
- Planned, belum tersedia di repository: layanan Data Science Python dan layanan Gen AI REST API.
- npm workspaces: frontend dan backend.

## Menjalankan lokal

Prasyarat: Node.js `>=22.13.0`, npm `>=10`, dan Docker Desktop dengan Docker Compose.

Di PowerShell pada root repository:

```powershell
Copy-Item .env.example .env
```

Edit `.env`: ganti placeholder `POSTGRES_PASSWORD` dan samakan password pada `DATABASE_URL`.
Ganti `JWT_SECRET` dengan nilai acak minimal 32 karakter; contoh generator:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Lalu jalankan:

```powershell
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run db:seed:demo-users
npm run dev
```

Frontend tersedia di `http://localhost:5173`, backend di `http://localhost:4000`. Seed hanya
`db:seed` memasukkan data contoh sintetis berlabel `[SINTETIS]` dan tidak membuat akun login. Untuk
login lokal, isi `LOCAL_DEMO_AIMAR1_PASSWORD`, `LOCAL_DEMO_AIMAR2_PASSWORD`, dan
`LOCAL_DEMO_AIMAR3_PASSWORD` di `.env` dengan password berbeda minimal 12 karakter, lalu jalankan
`npm run db:seed:demo-users`. Akun `aimar1` adalah Pemilik, `aimar2` Admin, dan `aimar3` Kasir.
Password tidak ditampilkan atau disimpan ke source control. Seed akun demo ditolak saat
`NODE_ENV=production`, dan tidak akan menimpa akun non-sintetis. Jangan jalankan seed atau migration
pada database bersama/production tanpa review.

Untuk menghentikan database lokal: `npm run db:down`.

## Endpoint backend

Semua endpoint memakai prefix `/api/v1`.

| Area                | Endpoint utama                                                 | Akses                                       |
| ------------------- | -------------------------------------------------------------- | ------------------------------------------- |
| Health              | `GET /health`, `GET /ready`                                    | Publik                                      |
| Auth                | `POST /auth/login`, `GET /auth/me`                             | Login publik; profil perlu Bearer JWT       |
| Kategori            | `GET /categories`, `POST /categories`, `PATCH /categories/:id` | Baca terautentikasi; ubah Owner/Admin       |
| Pemasok             | `GET/POST /suppliers`, `PATCH /suppliers/:id`                  | Owner/Admin                                 |
| Obat                | `GET/POST /medicines`, `PATCH /medicines/:id`                  | Baca terautentikasi; ubah Owner/Admin       |
| Riwayat harga       | `GET /medicines/:id/price-history`                             | Owner/Admin                                 |
| Penerimaan          | `POST /receipts`                                               | Owner/Admin                                 |
| Kedaluwarsa         | `GET /expiry?withinDays=30`                                    | Owner/Admin                                 |
| Stok inventori      | `GET /inventory/stock?page=1&limit=20`                         | Owner/Admin                                 |
| Penjualan           | `POST /sales/validate`, `POST /sales`                          | Kasir; `POST /sales` wajib Idempotency-Key  |
| Riwayat transaksi   | `GET /sales`, `GET /sales/:id`                                 | Owner/Admin; Kasir hanya transaksi miliknya |
| Ringkasan penjualan | `GET /sales/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`             | Owner                                       |
| Pergerakan stok     | `GET /sales/stock-movements`                                   | Owner/Admin                                 |

`POST /sales` menyimpan transaksi, snapshot harga jual/modal, pengurangan stok FEFO, dan stock
movement dalam satu database transaction. Batch yang sudah lewat tanggal kedaluwarsa tidak dipakai;
aturan sementara mengizinkan batch pada tanggal expiry itu sendiri. `invoiceNo` sementara memakai
UUID transaksi. `GET /inventory/stock` mengembalikan total stok dan rincian batch tanpa harga modal; tiap batch
membawa label sintetisnya. `GET /sales/summary` memakai rentang tanggal inklusif, hanya menghitung
transaksi selesai, dan mengembalikan omzet, HPP, laba kotor, margin sebagai rasio (`null` bila omzet
nol), serta `dataSource` (`synthetic`, `operational`, `mixed`, atau `empty`) agar data demo tidak
disajikan sebagai data aktual.

## Data, keselamatan, dan batas produk

- Data Apotek Gen Z belum tersedia/diizinkan; data lokal untuk demonstrasi harus sintetis dan
  dikenali melalui label `[SINTETIS]` serta `is_synthetic`.
- Dataset starter Data Science sintetis dan kontrak integrasi draft tersedia di
  [`docs/integrations/`](./docs/integrations/); dataset dapat dibuat ulang dengan
  `npm run data:synthetic:generate`.
- Jangan menambahkan identitas pelanggan atau informasi resep yang dapat mengidentifikasi pasien.
- Password, token, API key, dan nilai rahasia tidak boleh masuk source control.
- Kasir tidak menerima endpoint yang menampilkan harga modal; stok dan harga selalu diverifikasi
  backend.
- Asisten AI (saat kelak dibuat) hanya untuk konteks operasional apotek, bukan diagnosis, terapi, atau
  rekomendasi dosis.
- Kontrak schema/migration sementara perlu ditinjau Aimar/tim sebelum integrasi lintas cabang atau
  penggunaan production.

## Jadwal Asah

Project Plan menetapkan Minggu 1 (20–26 Nov 2026), Minggu 2 (27 Nov–3 Des), Minggu 3 (4–10 Des),
Minggu 4 (11–17 Des), dan buffer finalisasi (18–20 Des). Targetnya fitur utama terintegrasi pada
akhir Minggu 3; Minggu 4 untuk regression, perbaikan, dan dokumentasi.

## Pemeriksaan

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run format:check
```

Dokumen acuan produk dan cara kerja ada di `agent/`; migration aplikasi aktif ada di
`database/migrations/`.
