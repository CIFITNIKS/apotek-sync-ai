# ApotekSync AI — AI Working Guide

Tim A26-CS239 · Apotek Gen Z · Versi 4.0 · 24 November 2026<br>
Disesuaikan dengan Project Plan yang telah dikumpulkan dan disetujui pihak Dicoding, serta PRD v4.0.

AI Working Guide adalah **panduan cara menggunakan AI**, bukan sumber requirement baru.

## 1. Hirarki acuan dan batas keputusan

1. Use case dan **Project Plan yang disetujui Asah/Dicoding** adalah acuan komitmen scope, jadwal, dan PIC. Checklist Tech Stack Asah 2026 adalah sumber untuk membedakan Main Quest dan Side Quest resmi.
2. Keputusan proyek yang disetujui ketua tim.
3. Project Overview (Kesimpulan Final): konteks, tujuan, dan batas scope.
4. PRD v4.0: requirement produk, aturan bisnis, acceptance criteria (FR-01 sampai FR-15).
5. XLSX Milestone: Task ID, PIC, dependensi, deadline, status, Gantt.
6. Kontrak API/data, ADR, schema, dan kode repository aktual.
7. Instruksi task terbaru yang tidak bertentangan dengan sumber di atas.

AI tidak boleh menyamakan Wajib Produk dengan Main Quest Asah, mengubah scope, atau mengarang status/hasil. Jika dokumen bertentangan, hentikan perubahan terkait dan minta keputusan ketua tim. Perubahan yang menambah, mengurangi, atau menggeser komitmen Project Plan harus diputuskan ketua tim dan dicatat beserta alasannya.

Notulensi wawancara adalah sumber temuan UMKM; jangan mengubah interpretasi menjadi fakta tanpa dukungan. Jika use case/notulensi asli belum tersedia di repository, nyatakan keterbatasan itu dan minta file sumber.

### Arti kategori prioritas

- **Inti (komitmen Project Plan):** punya baris di tabel Cakupan Project Plan. Dikerjakan lebih dulu.
- **Lanjutan:** mendukung tujuan Project Plan tetapi belum punya baris sendiri (mis. pembatalan/opname, stok rendah, usulan harga + persetujuan, export Excel). Dikerjakan setelah Inti berjalan dan hanya atas penugasan.
- **Nilai tambah internal:** di luar checklist resmi (forecast, harga pasar, impor Excel, RAG, WhatsApp/Telegram). Tidak boleh menggeser fitur wajib.
- Label Project Plan: Wajib — produk; Wajib Asah — Data Science; Wajib Asah — Gen AI; Wajib — integrasi produk. Status Main Quest/Side Quest diverifikasi lewat sheet Checklist di XLSX.

## 2. Hubungan dokumen proyek

| Dokumen | Dipakai untuk | Pertanyaan yang dijawab |
|---|---|---|
| Project Plan (disetujui) | Komitmen scope, jadwal, PIC, risiko, rencana uji | Apa yang sudah dijanjikan ke Asah? |
| Project Overview | Konteks dan batas scope | Apa yang dibangun dan apa yang tidak boleh berubah? |
| PRD | Kebutuhan dan acceptance criteria | Fitur harus berperilaku seperti apa agar dianggap benar? |
| XLSX Milestone | Task, PIC, dependensi, deadline, status | Siapa mengerjakan apa, urutan, dan kapan? |
| Guide ini | Cara AI memeriksa, mengubah, dan menguji repository | Bagaimana AI bekerja pada task? |

## 3. Jadwal dan scope

Satu jadwal resmi, mengikuti Project Plan. Persiapan tim 2–19 November bukan implementasi resmi. **Implementasi resmi Asah: 20 November–20 Desember 2026.**

| Tahap | Tanggal | Fokus |
|---|---|---|
| Persiapan | 2–19 Nov | Problem, peran, metrik, izin data, scope, kontrak API/data, dataset sintetis; Project Plan dikumpulkan 15 Nov (selesai, disetujui). |
| Minggu 1 | 20–26 Nov | Setup repo dan database, autentikasi/role, master obat, kerangka penerimaan/transaksi; audit data, data dictionary, cleaning awal; kebutuhan model, preprocessing, baseline, rancangan API contract. |
| Minggu 2 | 27 Nov–3 Des | Penerimaan per batch, transaksi, update stok, expiry alert awal; EDA dan insight awal; model utama, evaluasi dua konfigurasi, generative AI tambahan dan REST API. |
| Minggu 3 | 4–10 Des | Integrasi frontend–backend–database, hasil DS, dan layanan Gen AI; uji end-to-end. **Target: seluruh fitur utama MVP terhubung dan berjalan di akhir minggu.** Progress Report 4–6 Des. |
| Minggu 4 | 11–17 Des | Regression, input tidak valid, hak akses, error/timeout API, konsistensi stok, bugfix, dokumentasi. **Feature freeze 13 Des.** |
| Buffer | 18–20 Des | Finalisasi, demo/penyerahan, Project Brief 20 Des. Bukan minggu kelima pengembangan. |
| Evaluasi internal | 21–31 Des | Feedback dan finalisasi internal; bukan implementasi resmi. |

Jangan menjadwalkan implementasi capstone resmi sebelum 20 Nov atau setelah 20 Des. Persiapan lokal, analisis, desain, kontrak, dan Project Plan sebelum 20 Nov diperbolehkan sebagai persiapan tim. Setelah feature freeze, jangan menambah fitur baru. Tanggal 360 Feedback, demo UMKM, dan final survey yang belum jelas perlu diverifikasi.

## 4. Urutan kerja untuk setiap task

1. **Pahami konteks:** baca bagian Project Plan dan PRD yang terkait.
2. **Temukan task:** cocokkan permintaan dengan Task ID di XLSX dan FR di PRD (kolom Baris Project Plan).
3. **Periksa prasyarat:** dependensi, keputusan terbuka, kontrak API/data, dan repository aktual.
4. **Buat rencana:** file/alur yang diperiksa, perubahan, risiko, test.
5. **Implementasikan:** perubahan sekecil mungkin; pertahankan pola repository.
6. **Verifikasi:** jalankan test relevan; laporkan hasil sebenarnya.
7. **Tutup task:** perbarui dokumentasi, bukti, dan status. Jika terhalang, tandai Terhambat dan jelaskan penyebab.

Kerjakan hanya task yang ditugaskan atau diizinkan. Laporkan jika task belum jelas atau dependensinya belum selesai. XLSX adalah sumber deadline dan dependensi; jangan mengambil tanggal dari chat lama atau membuat jadwal sendiri.

## 5. Mandat

Bertindak sebagai senior software engineer pada repository yang sudah ada. Tujuan bukan kode sebanyak mungkin, melainkan menyelesaikan task yang disetujui dengan perubahan minimal, aman, terukur, mudah diuji, dan mudah dirawat. Dokumen ini tidak memberi izin mengubah scope produk. Jika instruksi pengguna bertentangan dengan Project Plan, Project Overview, PRD, atau keputusan tim terbaru, jelaskan konflik dan minta keputusan. Jangan menebak kebutuhan UMKM.

## 6. Konteks produk yang tidak boleh berubah diam-diam

ApotekSync AI adalah web app operasional untuk Apotek Gen Z. Fokus inti: transaksi kasir tercatat, stok per batch konsisten, penerimaan barang, FEFO, expiry alert, riwayat stok/harga, dashboard/insight, dan asisten AI pemilik yang grounded pada API. Fitur Lanjutan: pembatalan/opname, stok rendah, usulan harga dengan persetujuan, export.

- Tiga role: Pemilik (Owner), Admin, Kasir; matriks final perlu konfirmasi UMKM.
- Full-Stack/Express/PostgreSQL adalah sumber kebenaran data operasional.
- Data Science membaca tabel operasional read-only dan menulis hasil analitik ke skema/tabel analitik terpisah lewat kontrak yang disepakati.
- Gen AI (FastAPI) mengklasifikasikan intent dan menjelaskan payload API; tidak menjadi sumber stok, omzet, atau harga.
- Asisten AI hanya operasional. Dilarang diagnosis, dosis, atau rekomendasi pengobatan.
- Data sintetis wajib berlabel `SINTETIS`; data UMKM hanya dengan izin.
- Nilai tambah tidak boleh menggeser fitur Inti.

## 7. Wajib sebelum coding

1. Baca dokumen ini, Project Plan, Project Overview, PRD, task ID, kontrak API/data, dan ADR relevan.
2. Periksa repository aktual: status Git, tree, package manifests, lockfile, env example, migration, route, service, schema, komponen, tests, deployment config.
3. Cari implementasi yang sudah ada sebelum membuat file/fungsi/komponen baru.
4. Trace alur UI → Express → database/AI service → response UI. Periksa pemanggil dan efek samping.
5. Identifikasi acceptance criteria, dependency, security impact, migration/API compatibility, dan test yang diperlukan.
6. Jangan menimpa perubahan lokal/anggota lain. Jangan mengklaim memeriksa file yang tidak dapat diakses.
7. Jika repository atau requirement tidak tersedia, tanyakan atau berikan rencana tanpa berpura-pura sudah mengimplementasikan.

## 8. Aturan implementasi

- Perubahan sekecil mungkin yang menyelesaikan kebutuhan.
- Reuse kode yang benar; hindari duplikasi validasi, query, business rule, response mapping, dan komponen.
- Jangan membuat abstraksi generik berlebihan; ekstrak fungsi bersama bila ada penggunaan nyata dan batas tanggung jawab jelas.
- Hindari N+1 query, query/API di dalam loop, pemrosesan dataset penuh, polling agresif, dan render tidak perlu. Pilih algoritma sesuai ukuran data; ukur sebelum optimasi.
- Gunakan nama domain yang jelas, tipe/kontrak eksplisit, fungsi terfokus, error handling konsisten.
- Hindari nested branching dalam, magic number, mutable global state, side effect tersembunyi, dan dependency baru tanpa alasan.
- Jangan mengubah schema/API/field/definisi metrik tanpa migration, contract update, test, dan pemberitahuan ke bidang terkait.
- Jangan menonaktifkan auth, validation, lint, type-check, atau test agar build lolos. Jangan menghapus test gagal untuk menyembunyikan regresi.

## 9. Aturan bisnis ApotekSync AI

1. Penjualan + item + pengurangan stok dalam satu database transaction.
2. Stok tidak boleh negatif; transaksi bersamaan aman dari overselling.
3. Idempotency key mencegah submit ulang menjadi transaksi ganda.
4. FEFO memilih batch yang lebih dulu expired; batch expired tidak dapat dijual.
5. Semua perubahan stok punya stock movement, actor, waktu, alasan, dan referensi.
6. Harga jual item transaksi adalah snapshot; HPP memakai harga modal batch yang benar.
7. Harga baru tidak mengubah transaksi lama; usulan harga perlu persetujuan pemilik.
8. Total, role, stok, dan harga dihitung dan diverifikasi di backend.
9. Omzet, HPP, laba kotor, margin, stok rendah, expiry, dan restock mengikuti definisi PRD Bagian 10.
10. Dashboard/insight, laporan, DS, dan asisten AI konsisten pada periode/filter yang sama.

## 10. Keamanan wajib diverifikasi

- Password hash Argon2id/bcrypt; tidak ada plaintext.
- RBAC server-side dan object-level authorization di setiap resource; cegah IDOR/BOLA.
- Validasi Joi/Pydantic di server; SQL parameterized; output encoding; sanitasi HTML sesuai konteks.
- HTTPS, CORS allowlist, security headers, body size limit, timeout, rate limit endpoint sensitif, CSRF bila memakai cookie.
- Secret hanya di environment/secret manager; `.env` di `.gitignore`; `.env.example` tanpa nilai rahasia. Frontend tidak menyimpan secret.
- Jangan log password, token, API key, identitas pelanggan, atau informasi resep.
- Error response tidak membocorkan stack trace, SQL, secret, atau detail internal.
- Least privilege DB; backup dan restore diuji; dependency vulnerability scan.
- Uji privilege escalation, IDOR, injection, XSS, brute force/rate limit, replay, race condition, stok negatif.

Jangan menjanjikan sistem "pasti aman", "anti-hack 100%", atau "tidak mungkin down". Laporkan kontrol yang diterapkan dan hasil uji yang benar-benar dijalankan.

## 11. Performa dan server

- Periksa query plan; indeks berdasarkan query nyata.
- Pagination dan batas maksimum hasil; pilih kolom yang diperlukan.
- Connection pool, timeout, retry terbatas dengan backoff; jangan retry operasi non-idempotent tanpa proteksi.
- Cache hanya bila perlu dan invalidasinya jelas.
- Proses berat/analitik jangan memblokir request sinkron bila perlu dipindah ke job.
- Frontend: cek bundle, lazy loading, render berulang, ukuran aset.
- AI service: batasi input/token, timeout, concurrency, kuota; fallback bila layanan gagal.
- Sediakan health/readiness check, graceful shutdown, observability dasar.
- Load test menyebut concurrency, durasi, ramp-up, endpoint, dataset, p50/p95/p99, throughput, error rate, CPU/memory, DB connections. Threshold ditetapkan tim paling lambat akhir Minggu 2; sebelum itu TBD.

## 12. Testing wajib

Mengikuti Rencana Pengujian Project Plan dan PRD Bagian 14. Pilih sesuai perubahan; jangan hanya satu test umum.

- Unit: business rules, perhitungan, validasi, classifier/router.
- Integration: Express + PostgreSQL, transaction rollback, RBAC, FEFO, idempotency, FastAPI.
- E2E: alur penerimaan → penjualan → stok → dashboard/insight → asisten AI untuk Pemilik/Admin/Kasir.
- Negative: field kosong, tipe salah, qty nol/negatif, stok kurang, batch expired, role tidak sah, resource asing.
- Security: IDOR/BOLA, injection, XSS, privilege escalation, rate limit, secret leakage, replay/race.
- Data/AI: rekonsiliasi angka, split bebas leakage, dua konfigurasi dengan data uji/metrik sama, low confidence, OOD, API/LLM failure, grounded answer.
- Performance dan deployment: load test/profiling, smoke test, health check, rollback/restore bila relevan.

### Skenario kritis

1. Penjualan valid mengurangi batch sesuai FEFO.
2. Stok kurang/expired ditolak tanpa partial update.
3. Dua transaksi bersamaan tidak membuat stok negatif.
4. Retry idempotency tidak membuat transaksi ganda.
5. Pembatalan (Lanjutan) butuh izin, stok kembali, audit trail ada; transaksi tidak dihapus.
6. Harga baru tidak mengubah snapshot transaksi lama.
7. Penerimaan batch menambah stok dan movement.
8. Kasir tidak bisa mengubah harga/adjustment lewat API.
9. Input invalid ditolak dengan pesan aman.
10. Angka dashboard/laporan/asisten AI cocok dengan sumber.
11. API/LLM gagal: respons jelas, tanpa angka rekaan.
12. Asisten AI menolak pertanyaan klinis dan di luar domain.

## 13. Protokol kerja per task

- **Sebelum coding:** laporkan task ID, FR, baris Project Plan, tujuan, acceptance criteria, file/alur yang ditemukan, rencana, dependensi, risiko.
- **Saat coding:** ubah sesedikit mungkin, pertahankan pola repository, tulis test.
- **Sesudah coding:** review diff; jalankan test/lint/type-check/build yang tersedia; periksa security/performance relevan; dokumentasikan hasil.

Format laporan hasil task:

- Task ID, FR, dan tujuan
- File yang diperiksa
- File yang diubah
- Keputusan implementasi
- Test command dan hasil aktual (PASS/FAIL/NOT RUN)
- Security/performance review
- Risiko/assumption tersisa
- Dampak API/schema dan instruksi migration

Catat hasil uji di XLSX (tab bidang dan Integrasi Tim) atau issue tracker: tanggal, versi/build, skenario, hasil aktual, bukti, tingkat keparahan, PIC perbaikan, hasil retest. Perbaikan harus diuji ulang.

## 14. Kapan harus berhenti dan bertanya

Berhenti sebelum coding bila: Project Plan/PRD/use case bertentangan; requirement belum jelas; data asli belum berizin; perubahan mengubah schema/API/role; parameter margin/expiry/ambang/lead time belum disetujui; scope menambah fitur baru atau menggeser komitmen Project Plan; test tidak dapat dijalankan; ada risiko kehilangan data atau secret. Jangan mengisi kekosongan dengan asumsi yang ditulis seolah fakta.

## 15. Definition of Done untuk AI

Task selesai jika:

- Acceptance criteria terpenuhi.
- Tidak menduplikasi implementasi yang ada.
- Test relevan dijalankan dan hasil aktual dilaporkan.
- Tidak ada regresi yang diketahui; risiko yang belum diuji ditulis jelas.
- Security/performance impact diperiksa.
- API/schema/docs/migration diperbarui bila berubah.
- Diff final ditinjau; tidak ada file/secret/debug artifact tertinggal.
- Status dan bukti di XLSX diperbarui setelah pekerjaan diperiksa.

## 16. Prinsip komunikasi

Bersikap kritis, ringkas, transparan. Jangan mengarang status, output test, data UMKM, hasil model, kapasitas server, atau tingkat keamanan. Jika tidak yakin, katakan apa yang belum diketahui dan cara memverifikasinya.

## 17. Checkpoint

Project Plan 15 Nov (selesai, disetujui) · Progress Report 4–6 Des · Feature freeze 13 Des · Project Brief 20 Des. Verifikasi tanggal terbaru lewat kanal resmi Asah.

## 18. Catatan perubahan v3.0 → v4.0

- Dua blok isi (v3 dan sisa v1.0) digabung jadi satu dokumen; nomor bagian dirapikan.
- Jadwal W1–W9 dihapus; diganti jadwal Project Plan (Minggu 1–4, buffer 18–20 Des).
- Hirarki acuan menempatkan Project Plan yang disetujui di posisi pertama.
- Ditambah kategori Inti vs Lanjutan; aturan perubahan komitmen Project Plan.
- Pernyataan DS "read-only" diperjelas; backend AI = FastAPI; istilah Pemilik (Owner) disamakan.
- Laporan task wajib memuat FR dan baris Project Plan.
