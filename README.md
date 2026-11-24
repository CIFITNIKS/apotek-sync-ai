# ApotekSync AI

Aplikasi web operasional untuk Apotek Gen Z. Project Plan menjadi acuan komitmen scope, jadwal, dan
PIC; PRD v4.0 merinci perilaku fitur dan acceptance criteria. Repository ini menggunakan npm
workspaces untuk frontend dan backend; layanan Data Science dan Gen AI tetap terpisah sesuai batas
arsitektur PRD.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: Node.js, TypeScript, Express, Joi, PostgreSQL.
- Database: PostgreSQL melalui Docker Compose; perubahan schema menggunakan migration versioned.

## Prasyarat

- Node.js `>=22.13.0` (versi standar lokal: `24.19.0`).
- npm `>=10`.
- Docker Desktop dengan Docker Compose.

## Menjalankan secara lokal

Di PowerShell dari root repository:

```powershell
Copy-Item .env.example .env
```

Edit `.env` dan ganti `replace-with-local-dev-password` pada `POSTGRES_PASSWORD` serta
`DATABASE_URL` dengan password lokal yang sama. Nilai contoh hanya untuk development lokal.
Ganti `JWT_SECRET` dengan nilai acak minimal 32 karakter; buat dengan
`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.

```powershell
npm install
npm run db:up
npm run dev
```

Frontend tersedia di `http://localhost:5173`; backend di `http://localhost:4000`. Endpoint
operasional awal:

- `GET /api/v1/health` — liveness tanpa ketergantungan database.
- `GET /api/v1/ready` — readiness berdasarkan koneksi database.
- `POST /api/v1/auth/login` dan `GET /api/v1/auth/me` — autentikasi Bearer JWT.
- `POST /api/v1/sales/validate` — validasi keranjang Kasir; belum menyimpan transaksi atau
  mengubah stok, dan masih menunggu schema master obat/batch yang disepakati.

Login dibatasi maksimal 5 percobaan gagal per IP dalam 15 menit menggunakan in-memory limiter.
Sebelum deployment multi-instance, ganti penyimpanan limiter ke shared store.
Migration belum membuat akun awal; login memerlukan akun yang diprovisikan melalui mekanisme yang
disetujui tim.

Untuk mematikan database: `npm run db:down`.

## Pemeriksaan

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run format:check
```

## Aturan repository

- Jangan commit `.env`, kredensial, data UMKM yang belum diizinkan, atau data pelanggan/resep.
- Tandai seluruh data sintetis dengan `SINTETIS`.
- Project Plan menjadi acuan scope, jadwal, dan PIC; jangan mengubah API/schema/role atau membuat
  fitur sebelum kontrak dan keputusan tim terkait disepakati.
- Simpan migration baru di `database/migrations`; jangan mengubah migration yang sudah diterapkan.
- Folder `agent/faishal/` berisi pekerjaan pribadi dan dikecualikan dari Git.

PRD dan panduan AI berada di `agent/`. Draft Faishal tidak dianggap sebagai kontrak final sampai
disetujui bersama pemilik master obat/batch, Data Science, Gen AI, dan ketua tim.
