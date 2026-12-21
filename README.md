# ApotekSync AI

ApotekSync AI adalah aplikasi web operasional untuk Apotek Gen Z yang direncanakan oleh tim
capstone Asah 2026 **A26-CS239**. Tujuan utamanya adalah membantu pencatatan penjualan dan
penerimaan, menjaga stok per batch, memantau kedaluwarsa, serta menyediakan laporan operasional.
Project Plan yang disetujui menjadi acuan scope, jadwal, dan PIC; PRD v4.0 menjelaskan kebutuhan
dan kriteria penerimaan.

## Panduan penggunaan (tautan langsung)

Panduan lengkap untuk Pemilik, Admin, dan Kasir tersedia dalam satu dokumen, mulai dari membuka
aplikasi, mencatat penerimaan, melakukan transaksi, sampai membaca hasil laporan dan jawaban
asisten AI:

- **[Dokumen guideline: Panduan Penggunaan ApotekSync AI (PDF)](./docs/panduan-penggunaan/Panduan-Penggunaan-ApotekSync-AI.pdf)**
- **[Versi README dan daftar tangkapan layar](./docs/panduan-penggunaan/README.md)**
- [Versi HTML untuk cetak ulang](./docs/panduan-penggunaan/panduan.html)
- Tautan repositori:
  [panduan](https://github.com/CIFITNIKS/apotek-sync-ai/blob/dev/docs/panduan-penggunaan/README.md)
  ·
  [PDF](https://github.com/CIFITNIKS/apotek-sync-ai/raw/dev/docs/panduan-penggunaan/Panduan-Penggunaan-ApotekSync-AI.pdf)
- Alamat demo publik yang disiapkan: `apotekgenz.web.id`. Untuk pengembangan lokal,
  `http://localhost:5173`.

Panduan ini memakai bentuk dokumen guideline (bukan video demo). Tangkapan layar di dalamnya
diambil dari aplikasi yang berjalan dan disimpan di
[`docs/panduan-penggunaan/gambar/`](./docs/panduan-penggunaan/gambar/), jadi tidak perlu
dikumpulkan lagi di bab tersendiri.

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
adalah **kontrak sementara untuk development dan pengujian sintetis**; tim perlu meninjau
nama field, aturan penerimaan, serta keputusan invoice/expiry sebelum kontrak dipakai bersama atau
production. API menyediakan ringkasan stok per obat/batch, ringkasan penjualan per periode beserta
rincian bulanan, endpoint insight, dan ekspor pembukuan.

Frontend menyediakan dashboard penjualan khusus Pemilik dengan grafik omzet bulanan, pilihan satu
tahun penuh atau rentang hingga lima tahun, ekspor Excel, dan cetak/PDF. Dashboard Admin berfokus
pada operasional, termasuk ringkasan transaksi, stok, batch kedaluwarsa, dan rekomendasi restock.
Fitur lain yang terhubung mencakup login, POS kasir dan struk cetak, riwayat transaksi, pengelolaan
master obat, penerimaan, stok, serta perubahan dan riwayat harga. Riwayat transaksi tidak
menampilkan HPP/modal.
Menu data yang sedang dibuka menerima pembaruan langsung melalui Server-Sent Events (SSE) setelah
perubahan berhasil, termasuk transaksi, master obat, penerimaan, opname, dan aktivitas audit.
Dashboard juga melakukan polling tiap 5 detik sebagai cadangan. Hub SSE saat ini berjalan di memori
per proses backend; deployment dengan beberapa instance memerlukan kanal pub/sub bersama.

Skema `analytics` (migration 003), endpoint insight/ekspor, dan `POST /ai/chat` (proxy ke FastAPI)
tersedia di backend. Insight belum menyajikan hasil saat tabel analytics kosong; pengisian tabel
oleh job Data Science dan layanan FastAPI tersedia sebagai service terpisah di repository ini.

Kontrak lintas tim (skema analytics, alur data, `POST /ai/chat`, taxonomy jawaban AI) terdokumentasi
di [`agent/APOTEKSYNC_ERD_KONTRAK_v1.md`](./agent/APOTEKSYNC_ERD_KONTRAK_v1.md); pemberitahuan
status untuk tim DS dan AE ada di [`agent/NOTICE_DS_AE_2026-12-08.md`](./agent/NOTICE_DS_AE_2026-12-08.md).
Endpoint insights menjawab `{"available": false}` selama tabel analytics masih kosong - ini bukan
error. `POST /ai/chat` menjawab `service_unavailable` selama `AI_SERVICE_URL` belum diisi atau
layanan FastAPI belum berjalan.

## Teknologi

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Ekspor workbook Excel: `xlsx-js-style` (Ringkasan Omzet + sheet Pembukuan gaya apotek); cetak laporan dapat disimpan sebagai PDF dari dialog browser.
- Backend: Node.js, TypeScript, Express, Joi, PostgreSQL, JWT, bcrypt.
- Database: PostgreSQL melalui Docker Compose; schema menggunakan migration versioned.
- Data Science: FastAPI, pandas, scikit-learn, dan dashboard Streamlit.
- AI Service: FastAPI, classifier SVM tersimpan, dan formator jawaban deterministik.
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

Untuk menjalankan seluruh stack (PostgreSQL, backend, frontend, Data Science API, dashboard, dan AI
Service) lewat Docker:

```powershell
npm run stack:up
npm run db:migrate
npm run db:seed
npm run db:import-apotek
```

Layanan tersedia di:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4100/api/v1`
- Data Science API: `http://localhost:8101/api/v1/ds/health`
- Dashboard Data Science: `http://localhost:8501`
- AI Service: `http://localhost:8100/health`

Port host tersebut sengaja tidak memakai `4000`, `8000`, atau `5432` agar tidak bentrok dengan
project Docker lain. Endpoint `frontend` memakai `VITE_API_BASE_URL=http://localhost:4100/api/v1`
pada saat image dibangun. Untuk menghentikan seluruh stack: `npm run stack:down`.

`db:seed` hanya memasukkan fixture sintetis berlabel `[SINTETIS]` dan actor sistem nonaktif. Jika
masih ada akun sintetis legacy `aimar1`, `aimar2`, atau `aimar3`, seed menonaktifkannya dan mengganti
password_hash dengan nilai acak sehingga tidak bisa dipakai login. Untuk login lokal, password default
adalah `owner123`, `admin123`, dan `kasir123`; bisa dioverride lewat `LOCAL_DEMO_OWNER_PASSWORD`,
`LOCAL_DEMO_ADMIN_PASSWORD`, dan `LOCAL_DEMO_KASIR_PASSWORD` di `.env` dengan password berbeda minimal
8 karakter, lalu jalankan `npm run db:seed:demo-users`. Akun `owner` adalah Pemilik, `admin` Admin, dan
`kasir` Kasir. Seed akun demo ditolak saat `NODE_ENV=production`, dan tidak akan menimpa akun
non-sintetis. Jangan jalankan seed atau migration pada database bersama/production tanpa review.

Di STB, timer `apotek-sync-deploy.timer` menjalankan `scripts/auto-pull.sh` setiap menit. Skrip ini
fetch `origin/main`, reset ke commit terbaru, rebuild `postgres`, `ds-api`, `ai-service`, dan `backend`,
menjalankan migration, seed fixture sintetis, lalu seed ulang akun demo agar password role tetap sinkron dan akun legacy `aimar*` dinonaktifkan. Frontend tidak
di-rebuild di STB karena frontend di-deploy terpisah ke Vercel. Untuk memaksa rebuild tanpa commit baru, jalankan `FORCE_DEPLOY=1 scripts/auto-pull.sh`.

Untuk demo terintegrasi, jalankan layanan Data Science dan AI di dua terminal PowerShell tambahan
dari root repository:

```powershell
# Terminal Data Science
Set-Location data-science
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8001

# Terminal AI (terminal terpisah)
Set-Location ai-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Pastikan `AI_SERVICE_URL` di `.env` menunjuk ke `http://localhost:8000/chat` dan
`DS_API_BASE_URL` di `ai-service/.env` menunjuk ke `http://127.0.0.1:8001/api/v1/ds`.
Sebelum demo, pastikan `GET http://localhost:4000/api/v1/health` memberi status `ok` dan
`GET http://localhost:4000/api/v1/ready` memberi status `ready`. Jangan gunakan pertanyaan AI
tentang omzet hari ini, stok live, atau kedaluwarsa; fitur AI saat ini menjawab analitik historis.

Untuk menghentikan database lokal: `npm run db:down`.

## Endpoint backend

Semua endpoint memakai prefix `/api/v1`.

| Area                  | Endpoint utama                                                                                 | Akses                                       |
| --------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Health                | `GET /health`, `GET /ready`                                                                    | Publik                                      |
| Auth                  | `POST /auth/login`, `GET /auth/me`                                                             | Login publik; profil perlu Bearer JWT       |
| Pembaruan langsung    | `GET /events`                                                                                  | Semua role terautentikasi (SSE)             |
| Kategori              | `GET /categories`, `POST /categories`, `PATCH /categories/:id`                                 | Baca terautentikasi; ubah Owner/Admin       |
| Pemasok               | `GET/POST /suppliers`, `PATCH /suppliers/:id`                                                  | Owner/Admin                                 |
| Obat                  | `GET/POST /medicines`, `PATCH /medicines/:id`                                                  | Baca terautentikasi; ubah Owner/Admin       |
| Riwayat harga         | `GET /medicines/:id/price-history`                                                             | Owner/Admin                                 |
| Penerimaan            | `POST /receipts`                                                                               | Owner/Admin                                 |
| Kedaluwarsa           | `GET /expiry?withinDays=30`                                                                    | Owner/Admin                                 |
| Stok inventori        | `GET /inventory/stock?page=1&limit=20`                                                         | Owner/Admin                                 |
| Penjualan             | `POST /sales/validate`, `POST /sales`                                                          | Kasir; `POST /sales` wajib Idempotency-Key  |
| Riwayat transaksi     | `GET /sales`, `GET /sales/:id`                                                                 | Owner/Admin; Kasir hanya transaksi miliknya |
| Ringkasan penjualan   | `GET /sales/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`                                             | Owner/Admin                                 |
| Pergerakan stok       | `GET /sales/stock-movements`                                                                   | Owner/Admin                                 |
| Insights Data Science | `GET /insights/top-selling`, `GET /insights/forecast`, `GET /insights/restock-recommendations` | Owner/Admin                                 |
| Ekspor pembukuan      | `GET /export/pembukuan` (JSON), `GET /export/pembukuan.csv?from=YYYY-MM-DD&to=YYYY-MM-DD`      | Owner/Admin                                 |
| Asisten AI            | `POST /ai/chat`                                                                                | Semua role terautentikasi (sementara)       |

`POST /sales` menyimpan transaksi, snapshot harga jual/modal, pengurangan stok FEFO, dan stock
movement dalam satu database transaction. Batch yang sudah lewat tanggal kedaluwarsa tidak dipakai;
aturan sementara mengizinkan batch pada tanggal expiry itu sendiri. `invoiceNo` sementara memakai
UUID transaksi. `GET /inventory/stock` mengembalikan total stok dan rincian batch tanpa harga modal; tiap batch
membawa label sintetisnya. `GET /sales/summary` memakai rentang tanggal inklusif waktu Asia/Jakarta, hanya menghitung transaksi
selesai, dan mengembalikan omzet, HPP, laba kotor, margin sebagai rasio (`null` bila omzet nol),
`dataSource` (`synthetic`, `operational`, `mixed`, atau `empty`), serta ringkasan per bulan untuk
dashboard dan ekspor Owner.

## Data, keselamatan, dan batas produk

- Data operasional Apotek Gen Z (Mei-Desember 2026) sudah diimpor ke database lokal dengan
  `npm run db:import-apotek` (sumber: file Excel di `docs/`); baris berlabel `[SINTETIS]` dan
  `is_synthetic=true` tetap menandai data contoh dari seed. Angka modal/HPP sudah termasuk PPN 11%.
  Jalankan ulang dengan `npm run db:import-apotek -- --force` untuk mengganti seluruh data impor.
- Dataset starter Data Science sintetis dan kontrak integrasi draft tersedia di
  [`docs/integrations/`](./docs/integrations/); dataset dapat dibuat ulang dengan
  `npm run data:synthetic:generate`.
- Jangan menambahkan identitas pelanggan atau informasi resep yang dapat mengidentifikasi pasien.
- Password, token, API key, dan nilai rahasia tidak boleh masuk source control.
- Kasir tidak menerima endpoint yang menampilkan harga modal; stok dan harga selalu diverifikasi
  backend.
- Asisten AI (saat kelak dibuat) hanya untuk konteks operasional apotek, bukan diagnosis, terapi, atau
  rekomendasi dosis.
- Kontrak schema/migration sementara perlu ditinjau tim sebelum integrasi lintas cabang atau
  penggunaan production.

## Deviasi final pasca-audit

Sesuai keputusan pasca-audit 20 Des 2026, item berikut **tidak masuk cakupan final** karena feature
freeze 13 Des dan dicatat sebagai deviasi yang disetujui, bukan klaim berhasil:

- FR-07 pembatalan penjualan dan alasan pembatalan; opname stok tetap tersedia.
- Usulan harga dengan approval Pemilik, ambang stok rendah, grouping expiry per tanggal, dan URL demo
  publik/HTTPS.
- Integrasi DS yang membaca tabel operasional secara read-only dan menulis skema `analytics`; pipeline
  tetap memakai Excel → JSON/CSV → REST API.
- Pemakaian LLM proprietary pada jalur chat; runtime tetap memakai classifier + payload deterministik
  (`gemini_service.py` hanya artefak eksperimen).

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
