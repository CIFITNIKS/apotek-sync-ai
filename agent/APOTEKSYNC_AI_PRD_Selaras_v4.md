# ApotekSync AI — Product Requirements Document (PRD)

> **Dokumen kebutuhan produk (Product Requirements Document)**<br>
> Tim **A26-CS239** · UMKM **Apotek Gen Z** · Versi 4.0 — 24 November 2026<br>
> Disesuaikan dengan **Project Plan yang telah dikumpulkan dan disetujui pihak Dicoding**. Project Plan menjadi acuan tetap untuk komitmen scope dan jadwal; PRD ini merinci perilaku fitur di dalam komitmen tersebut.

## 1. Fungsi PRD dan hubungan antardokumen

PRD adalah acuan **fitur, aturan bisnis, batas scope, dan kriteria penerimaan**. Dokumen ini bukan daftar pembagian kerja.

| Dokumen | Gunakan untuk |
|---|---|
| Project Plan (disetujui Dicoding) | Komitmen scope, jadwal 4 minggu, PIC per bidang, sumber daya, risiko, rencana uji. |
| Project Overview / Kesimpulan Final | Konteks masalah, tujuan, solusi, pengguna, dan arah proyek. |
| PRD ini | Perilaku fitur, aturan bisnis, definisi metrik, acceptance criteria. |
| Milestone Tugas (.xlsx) | Task ID, PIC, dependensi, deadline, status, checklist, Gantt. |
| AI Working Guide | Cara AI coding assistant membantu pekerjaan teknis. |

**Urutan acuan:** use case dan Project Plan yang disetujui Asah → keputusan proyek yang disetujui ketua tim → PRD → XLSX → AI Working Guide. Jika ada konflik, jangan memilih sendiri; catat dan minta keputusan ketua tim. Perubahan yang menambah, mengurangi, atau menggeser komitmen Project Plan memerlukan keputusan ketua tim dan penjelasan perubahan beserta alasannya, sebagaimana diminta template Asah.

## 2. Label prioritas

- **Inti (komitmen Project Plan):** memiliki baris di tabel Cakupan Project Plan. Dikerjakan lebih dulu.
- **Lanjutan (mendukung tujuan Project Plan):** diturunkan dari tujuan yang tertulis di Project Plan (mis. pembaruan harga, laporan operasional) tetapi belum memiliki baris sendiri. Dikerjakan setelah fitur Inti berjalan; tidak boleh mengorbankan fitur Inti dan tidak dijanjikan sebagai hasil akhir sebelum diputuskan ketua tim.
- **Nilai tambah internal:** ide tambahan tim di luar checklist resmi (forecast, harga pasar, impor Excel, RAG SOP, WhatsApp/Telegram). Bersyarat; keputusan go/no-go pada checkpoint Progress Report.

Label pemenuhan program mengikuti Project Plan: **Wajib — produk**, **Wajib Asah — Data Science**, **Wajib Asah — Gen AI**, **Wajib — integrasi produk**. Untuk status pemenuhan Main Quest/Side Quest, rujuk sheet Checklist di XLSX dan Checklist Tech Stack Asah; jangan menyimpulkan pemenuhan Asah hanya dari label di PRD.

## 3. Jadwal resmi

Persiapan tim 2–19 November **bukan** periode implementasi resmi. Implementasi resmi Asah berlangsung **20 November–20 Desember 2026**. Jadwal di bawah mengikuti Project Plan dan menjadi satu-satunya acuan jadwal.

| Tahap | Tanggal | Fokus | Hasil/checkpoint |
|---|---|---|---|
| Persiapan | 2–19 Nov | Problem, peran, metrik, izin data, scope, rancangan, kontrak API/data, dataset sintetis, repository | **Project Plan dikumpulkan 15 Nov** (selesai dan disetujui) |
| Minggu 1 | 20–26 Nov | Setup repository dan database, autentikasi/role, master obat, kerangka penerimaan/transaksi; audit format data, data dictionary, cleaning awal; kebutuhan model, preprocessing, baseline, rancangan API contract | Fondasi berjalan; dataset awal tervalidasi/berlabel; kontrak API/data disepakati; bukti Main Quest per LP direncanakan |
| Minggu 2 | 27 Nov–3 Des | Penerimaan per batch, transaksi, update stok, expiry alert awal; EDA dan insight awal; model utama, evaluasi dua konfigurasi, generative AI tambahan dan REST API | Alur inti berjalan di development; analisis awal tersedia; perbandingan model terdokumentasi; endpoint AI dapat diuji |
| Minggu 3 | 4–10 Des | Integrasi frontend–backend–database, hasil Data Science, dan layanan Gen AI; uji end-to-end | **Seluruh fitur utama MVP terhubung dan berjalan pada akhir minggu**; URL demo dapat diuji; kontrak API stabil. Progress Report 4–6 Des; go/no-go nilai tambah |
| Minggu 4 | 11–17 Des | Regression, input tidak valid, hak akses, error/timeout API, konsistensi stok, perbaikan bug, dokumentasi | **Feature freeze 13 Des**; bug prioritas tinggi ditutup/dimitigasi; dokumentasi dan bukti Main Quest lengkap |
| Buffer | 18–20 Des | Finalisasi, demo/penyerahan hasil, tindak lanjut checkpoint | **Project Brief 20 Des**; batas implementasi resmi. Bukan minggu kelima pengembangan fitur |
| Evaluasi internal | 21–31 Des | Feedback, dokumentasi, persiapan demo sesuai tanggal resmi | Bukan implementasi resmi |

Setelah feature freeze, tidak ada fitur baru tanpa keputusan tim. Tanggal 360 Feedback, demo UMKM, dan final survey yang belum jelas harus diverifikasi melalui kanal resmi Asah. Detail PIC, dependensi, dan tanggal task harian ada di XLSX.

---

## 4. Ringkasan produk

ApotekSync AI adalah aplikasi web untuk mengintegrasikan penjualan, stok per batch, penerimaan barang, harga, expiry alert, laporan, analitik, dan asisten AI bagi pemilik. Tujuan utama: mengurangi selisih stok melalui pencatatan transaksi yang konsisten dan membantu pemilik memantau operasional. Sistem tidak menjamin selisih hilang; hasil bergantung pada disiplin pencatatan dan opname fisik.

## 5. Masalah dan bukti kebutuhan

- Ada penjualan yang tidak tercatat sehingga stok sistem dan fisik tidak cocok.
- Pencatatan masuk/keluar masih memakai Excel dan buku harian manual.
- Harga modal barang masuk berubah; pembaruan harga jual masih manual.
- Pemantauan expired dilakukan manual sekitar tanggal 27 setiap bulan.
- Data Excel stok/harga, catatan, SP, dan faktur disebut tersedia, tetapi kelengkapan dan izin belum dikonfirmasi.
- Selisih stok dan kerugian kedaluwarsa belum memiliki baseline terukur.

## 6. Tujuan dan metrik keberhasilan

1. Penjualan tersimpan dan mengurangi stok batch yang benar.
2. Penerimaan menambah stok per batch dan mencatat harga modal/expiry.
3. Stok tidak negatif; perubahan stok dan harga dapat ditelusuri.
4. Pemantauan expiry (Inti) serta stok rendah dan usulan harga (Lanjutan) bekerja berdasarkan parameter yang disepakati.
5. Dashboard/insight, DS, dan asisten AI memakai definisi angka yang sama.
6. Main Quest tiap Learning Path terpenuhi dan dibuktikan.

Tidak menetapkan target penurunan persentase sebelum baseline bersama UMKM tersedia.

## 7. Pengguna dan otorisasi

| Peran | Kebutuhan | Batas akses rancangan |
|---|---|---|
| Pemilik (Owner) | Pantau, laporan, rekomendasi, setujui harga, asisten AI | Data keuangan; kelola akun sesuai kebijakan UMKM |
| Admin | Master, pemasok, penerimaan, batch, opname, alert, usulan harga | Tidak otomatis mendapat akses semua data laba |
| Kasir | Cari obat, transaksi, struk, ajukan pembatalan | Tidak melihat harga modal atau melakukan adjustment |

RBAC ditegakkan di backend pada setiap endpoint dan resource. Matriks final menunggu konfirmasi Ka Ilham.

## 8. Ruang lingkup

### 8.1 MVP empat minggu (sesuai Project Plan)

Alur utama: pemilik/admin mengelola data obat dan pemasok → admin mencatat penerimaan berdasarkan faktur, batch, jumlah, harga modal, dan expiry → kasir mencatat penjualan → sistem memvalidasi dan memperbarui stok batch → pemilik/admin memantau stok, peringatan kedaluwarsa, laporan, analisis, dan informasi melalui asisten AI.

Cakupan diprioritaskan pada kebutuhan hasil wawancara: pencatatan penjualan konsisten, pencatatan penerimaan barang, pembaruan harga, dan pemantauan kedaluwarsa. Stok per batch, FEFO, audit trail, dashboard, analitik, dan asisten AI adalah rancangan implementasi tim, tidak diklaim sebagai permintaan eksplisit UMKM sebelum dikonfirmasi.

### 8.2 Di luar scope

Diagnosis penyakit, rekomendasi obat/dosis/terapi, payment gateway, integrasi otomatis ke sistem PBF, keputusan harga jual tanpa persetujuan pemilik, serta data pribadi pelanggan atau data resep yang dapat mengidentifikasi pasien. Nilai tambah bersyarat: impor Excel, pencocokan SP–faktur, forecast, harga pasar, RAG SOP, WhatsApp/Telegram.

### 8.3 Hasil akhir yang dikumpulkan

Aplikasi web MVP yang dapat diakses lewat browser, source code, database/schema, dokumentasi instalasi dan penggunaan, README dan sumber data, dokumentasi API/model, hasil pengujian, serta catatan demo dan feedback UMKM.

### 8.4 Menghubungkan PRD ke task

Gunakan FR-01 sampai FR-15 sebagai acuan kebutuhan. Kolom **Baris Project Plan** di Bagian 9 menghubungkan tiap FR dengan komitmen yang disetujui. Di XLSX, kolom **Trace fitur / checklist** menghubungkan task dengan FR atau Main Quest/Side Quest. Satu FR dapat dikerjakan beberapa task dan satu task dapat mendukung beberapa FR. Task selesai hanya setelah deliverable dan acceptance criteria relevan diperiksa.

## 9. Kebutuhan fitur dan kriteria penerimaan

Baris Project Plan: (1) Autentikasi dan hak akses; (2) Master obat, kategori, pemasok; (3) Penerimaan per batch; (4) Transaksi penjualan dan pembaruan stok; (5) Pemantauan batch dan kedaluwarsa; (6) Riwayat perubahan stok dan harga; (7) Analisis data dan insight (DS); (8) Model AI dan perbandingan konfigurasi; (9) Generative AI tambahan dan REST API; (10) Integrasi dashboard/insight dan asisten AI.

| ID | Kebutuhan | Acceptance criteria minimum | Prioritas | Baris Project Plan |
|---|---|---|---|---|
| FR-01 | Login/RBAC | Pemilik, Admin, Kasir dapat login; endpoint menolak role yang tidak berhak dengan pesan jelas. | Inti · Wajib — produk | 1 |
| FR-02 | Master obat/kategori/PBF | CRUD tervalidasi; kategori dan jenis obat tersimpan; pencarian/filter berjalan; input wajib kosong/invalid ditolak. | Inti · Wajib — produk | 2 |
| FR-03 | Penerimaan per batch | Faktur, pemasok, obat, qty, modal, nomor batch, expiry tersimpan; stok dan movement bertambah sesuai input; qty nol/negatif dan field kosong ditolak. | Inti · Wajib — produk | 3 |
| FR-04 | Penjualan kasir | Total dihitung backend; transaksi, item, dan pengurangan stok atomik; transaksi valid mengurangi stok tepat satu kali; transaksi tidak valid ditolak; struk sesuai snapshot harga. | Inti · Wajib — produk | 4 |
| FR-05 | FEFO dan stok | Batch terdekat expiry dipakai lebih dulu; batch expired ditolak; stok tidak negatif; retry tidak menggandakan transaksi; dua transaksi bersamaan pada stok terbatas tidak membuat stok negatif. | Inti · Wajib — produk | 4, 5 |
| FR-06 | Inventori dan riwayat | Stok total/per batch dan movement dapat ditelusuri. | Inti · Wajib — produk | 6 |
| FR-07 | Pembatalan dan opname | Pembatalan memerlukan alasan/otorisasi; transaksi tidak dihapus dan stok dikembalikan; opname menyimpan selisih dan alasan. | Lanjutan | Tidak punya baris sendiri; hasilnya tercatat di riwayat (6) |
| FR-08 | Harga | **Inti:** modal batch tersimpan; riwayat perubahan harga tercatat; harga lama tidak mengubah transaksi lama. **Lanjutan:** usulan harga memakai margin target dan disetujui pemilik. | Inti (riwayat) · Lanjutan (usulan) | 6 |
| FR-09 | Alert | **Inti:** batch mendekati/sudah expired dikelompokkan sesuai tanggal dan ditampilkan. **Lanjutan:** alert stok rendah sesuai ambang yang dikonfirmasi atau ditandai asumsi. | Inti (expiry) · Lanjutan (stok rendah) | 5 |
| FR-10 | Laporan/dashboard | Filter periode; omzet/HPP/laba/margin konsisten dengan backend dan tampil di dashboard/insight. Export Excel sesuai izin masuk Lanjutan. | Inti (dashboard/insight dasar) · Lanjutan (export) | 7, 10 |
| FR-11 | Analitik DS | Data dibersihkan; pertanyaan bisnis dijawab; temuan, asumsi, dan keterbatasan didokumentasikan; hasil dapat dipakai tim. Rekomendasi restock/harga berbasis aturan bersyarat sampai lead time dan margin dikonfirmasi. | Wajib Asah — Data Science | 7 |
| FR-12 | Classifier intent / model AI | Model diproses sesuai data; minimal dua konfigurasi dibandingkan pada data uji dan metrik yang sama; hasil aktual dan alasan pemilihan di README. | Wajib Asah — Gen AI | 8 |
| FR-13 | Asisten AI dan REST API | Intent → API → payload → LLM proprietary; layanan dapat diakses backend lewat REST API; angka hanya dari payload; empty/error/timeout/low-confidence ditangani; pertanyaan di luar konteks dan permintaan diagnosis/dosis ditolak sopan. | Wajib Asah — Gen AI | 9, 10 |
| FR-14 | UI/deployment | Responsif; status sukses/gagal/proses; dapat diakses lewat browser; URL demo dapat diuji. | Wajib — integrasi produk | 10 |
| FR-15 | Audit | Perubahan stok/harga/pembatalan menyimpan actor, waktu, alasan, referensi. | Inti · Wajib — produk | 6 |

## 10. Aturan bisnis dan definisi metrik

- Penjualan, item, dan stok: satu database transaction.
- Idempotency key untuk submit penjualan yang dapat terkirim ulang.
- FEFO; batch kedaluwarsa tidak dijual.
- Stock movement untuk setiap perubahan stok.
- Harga jual snapshot per item transaksi; HPP memakai modal batch terkait.
- Transaksi selesai = transaksi berstatus selesai dan tidak dibatalkan (definisi usulan, perlu konfirmasi).
- Omzet = Σ(qty × harga jual snapshot) transaksi selesai.
- HPP = Σ(qty × harga modal batch terjual) transaksi selesai.
- Laba kotor = omzet − HPP; margin = laba kotor / omzet.
- Stok rendah = stok total ≤ ambang obat.
- Hari menuju expired = tanggal expired − tanggal hari ini.
- Restock = rata-rata penjualan harian × (lead time + buffer days) − stok tersedia; lead time menunggu UMKM.
- Total, role, stok, dan harga diverifikasi di backend, bukan dipercaya dari frontend.

## 11. Data dan privasi

Prioritas data: data UMKM yang diizinkan (Excel, catatan masuk/keluar, SP, faktur). Tanpa izin, gunakan data sintetis berlabel `SINTETIS` pada data, UI demo, dan dokumentasi. Jangan meminta identitas pelanggan atau informasi resep. Data asli tidak diunggah ke layanan eksternal tanpa izin. Hasil tidak boleh diklaim sebagai kondisi aktual apotek bila memakai data sintetis.

## 12. Arsitektur

React/Vite/Tailwind → Express/Joi → PostgreSQL. Data Science (Python/Pandas/NumPy/scikit-learn) **membaca tabel operasional secara read-only** dan **menulis hasil analitik ke tabel/skema analitik terpisah** sesuai kontrak. Express menyajikan hasil itu ke dashboard dan asisten AI. FastAPI/Pydantic menyediakan classifier dan router (pilihan Flask pada Project Plan tidak dipakai kecuali ada keputusan tim). LLM API hanya merangkai jawaban dari payload terotorisasi. Frontend tidak mengakses database, secret, atau LLM langsung.

## 13. Kebutuhan kualitas sistem

### Security
- Password hashing Argon2id/bcrypt; secret hanya di environment.
- RBAC server-side, object-level authorization, rate limiting endpoint sensitif.
- Validasi server-side, SQL parameterized, CORS allowlist, HTTPS, security headers, body limit, timeout.
- Error response tanpa stack trace/secret; log tanpa token, password, data pelanggan/resep.
- Backup dan restore diuji; dependency vulnerability diperiksa.

### Performance dan reliability
- Hindari N+1, query berulang, payload besar, dan fetch seluruh tabel.
- Pagination, query terukur, indeks sesuai pola query, connection pool dan timeout.
- Retry terbatas; idempotency untuk transaksi; health check dan graceful shutdown.
- Load test: laporkan concurrency, durasi, dataset, p95, throughput, error rate, CPU/memory, DB connections. Threshold ditetapkan tim paling lambat akhir Minggu 2 (27 Nov–3 Des); sebelum itu berstatus TBD.

### Maintainability
- Modul per domain; validasi dan error handling konsisten.
- Tidak menambah dependency atau mengubah kontrak tanpa alasan dan persetujuan.
- Migration versioned; test dan dokumentasi diperbarui bersama perubahan.

## 14. Rencana pengujian

Mengikuti Rencana Pengujian Project Plan, ditambah pengujian keamanan dari Bagian 13. Hasil dicatat di XLSX (tab bidang dan Integrasi Tim) atau issue tracker: tanggal, versi/build, skenario, hasil aktual, bukti, tingkat keparahan, PIC perbaikan, hasil retest. Setiap perbaikan diuji ulang.

- **Unit:** business rules, perhitungan, validator, classifier.
- **Integration:** API + DB, rollback, RBAC, FEFO, idempotency.
- **E2E:** alur penerimaan → penjualan → stok → dashboard/insight → asisten AI untuk Pemilik/Admin/Kasir.
- **Negative:** kosong, tipe salah, qty nol/negatif, stok kurang, batch expired, role tidak sah.
- **Security:** IDOR/BOLA, privilege escalation, injection, XSS, rate limit, secret leakage, replay/race.
- **Data/AI:** rekonsiliasi angka, leakage check, dua konfigurasi dengan split dan metrik sama, OOD, low confidence, grounding, timeout API, data kosong.
- **Performance dan deployment:** load test, profiling, smoke test setelah deploy.

## 15. Risiko dan mitigasi

PIC mengikuti Project Plan.

| Risiko | Mitigasi | Cadangan | PIC |
|---|---|---|---|
| Data asli/izin belum tersedia atau format tidak seragam | Minta izin dan contoh data sejak awal; data dictionary | Data sintetis berlabel; tidak mengklaim kondisi aktual | Aufa, Aurel; koordinasi Aimar |
| Aturan kategori obat, batch, expiry, ambang stok, hak akses belum tervalidasi | Konfirmasi ke Ka Ilham sebelum mengunci; catat keputusan | Aturan konfigurabel berlabel asumsi | Faishal, Aimar |
| Waktu empat minggu terbatas; integrasi terlambat | Prioritaskan transaksi–stok–expiry; bekukan kontrak API; integrasi bertahap | Tunda fitur Lanjutan dan nilai tambah; sederhanakan dashboard/AI non-inti | Faishal |
| API AI lambat, kuota habis, atau gagal | Timeout, retry terbatas, validasi input, logging, error jelas | Jawaban berbasis template/data API atau nonaktifkan sementara | Abid, Arvin |
| Dataset kecil/tidak seimbang | Evaluasi kualitas dan distribusi; metrik sesuai tugas | Baseline sederhana; tanpa klaim akurasi produksi | Aufa, Aurel, Abid, Arvin |
| Anggota berhalangan atau pekerjaan menumpuk | PIC utama dan reviewer; update status rutin | Redistribusi dalam satu LP; utamakan task pemblokir | Faishal, seluruh anggota |

## 16. Open decisions

Arti kategori otomatis; izin data; baseline stok; margin target; ambang stok rendah/expired; lead time PBF; matriks hak akses (termasuk laba dan asisten AI); kelola akun Pemilik; pencatatan metode pembayaran (hanya dicatat, bukan payment gateway); retur/refund; status "transaksi selesai"; izin SOP/RAG; integrasi DS; sumber harga pasar; tanggal 360 Feedback, demo, final survey; keputusan apakah fitur Lanjutan (FR-07, stok rendah, usulan harga, export) masuk hasil akhir.

## 17. Checklist sebelum menyatakan siap dibagikan

- Setiap FR memiliki acceptance criteria yang dapat diuji dan kolom Baris Project Plan terisi.
- Task XLSX merujuk FR atau checklist program yang relevan.
- Label Wajib Asah dan Wajib produk tidak dicampur; status Main Quest diambil dari sheet Checklist.
- Data UMKM tetap sintetis sampai izin diterima.
- Jadwal resmi berakhir 20 Desember 2026; 21–31 Desember hanya evaluasi internal.
- Tidak ada perubahan komitmen Project Plan tanpa keputusan ketua tim dan catatan alasan.

## 18. Catatan perubahan v3.0 → v4.0

- Jadwal: dua versi (W1–W9 dan Persiapan/Eksekusi) diganti satu jadwal mengikuti Project Plan (Minggu 1–4, 20 Nov–17 Des; buffer 18–20 Des).
- Scope: fitur dipisah menjadi Inti (punya baris Project Plan) dan Lanjutan (belum punya baris). Tidak ada fitur dihapus.
- FR: label disamakan dengan Project Plan; kolom Baris Project Plan ditambah.
- Acceptance criteria diperjelas, bukan scope baru: konkurensi (FR-05), validasi input penerimaan (FR-03), penolakan permintaan klinis (FR-13), definisi transaksi selesai.
- Arsitektur: DS read-only ke tabel operasional, menulis ke skema analitik terpisah; backend AI = FastAPI.
- Nomor bagian dirapikan; bagian jadwal dan checklist dipindahkan ke posisi semestinya.
- Risiko diberi PIC sesuai Project Plan; open decisions diperluas.
