# Panduan Penggunaan ApotekSync AI

**Panduan operasional untuk Pemilik, Admin, dan Kasir — Apotek Gen Z**
Tim A26-CS239 · Asah 2026 · Versi 1.0 · 20 Desember 2026

---

## Tautan cepat

| Kebutuhan                             | Tautan                                                          |
| ------------------------------------- | --------------------------------------------------------------- |
| Versi cetak / PDF (dokumen guideline) | [Unduh PDF panduan](./Panduan-Penggunaan-ApotekSync-AI.pdf)     |
| Sumber HTML untuk cetak ulang         | [Buka panduan HTML](./panduan.html)                             |
| Bagian panduan di README utama        | [README utama](../README.md#panduan-penggunaan-tautan-langsung) |
| Alamat demo yang disiapkan            | `apotekgenz.web.id`                                             |
| Akses lokal saat pengembangan         | `http://localhost:5173`                                         |

Semua tangkapan layar di panduan ini diambil langsung dari aplikasi yang berjalan, bukan ilustrasi. File aslinya ada di folder [`gambar/`](./gambar/).

---

## Cara membaca panduan ini

Panduan ini dibaca seperti urutan kerja sehari-hari di apotek. Bagian **1–2** untuk semua orang, **3** khusus Kasir, **4** Admin, **5** Pemilik, **6** Asisten AI. Kalau Anda hanya mau mencari arti sebuah pesan, loncat ke **7. Arti pesan yang sering muncul** atau **8. Lampiran: daftar tombol dan glosarium**.

Tiga penanda yang dipakai:

- **Langkah** — urutan klik yang perlu diikuti.
- **Catatan lapangan** — kebiasaan kecil yang bikin pekerjaan lebih aman, misalnya kenapa keranjang perlu divalidasi dulu.
- **Artinya** — penjelasan pesan di layar yang sering bikin bingung.

Sebelum mulai, satu hal yang perlu diluruskan: Asisten AI di sini bukan tempat bertanya soal dosis, diagnosis, atau terapi. Fungsinya hanya merangkum data operasional yang sudah tercatat di sistem.

---

## 1. Membuka aplikasi

### 1.1 Alamat aplikasi

Ada dua alamat yang perlu diketahui:

| Kondisi                        | Alamat                  | Dipakai oleh                                |
| ------------------------------ | ----------------------- | ------------------------------------------- |
| Demo publik yang disiapkan tim | `apotekgenz.web.id`     | Panitia dan UMKM yang mencoba lewat browser |
| Pengembangan di komputer tim   | `http://localhost:5173` | Tim saat menjalankan `npm run dev`          |

Alamat publik `apotekgenz.web.id` dipakai setelah proses deploy selesai. Kalau alamat itu belum merespons, pakai alamat lokal sesuai README utama. Backend API lokal ada di `http://localhost:4100/api/v1`, tetapi Kasir, Admin, dan Pemilik tidak perlu mengetik alamat itu—semua lewat tampilan web.

Buka browser (Chrome atau Edge versi terbaru), ketik alamat, lalu tekan Enter. Tidak perlu install aplikasi tambahan.

**Alur membuka aplikasi lewat `apotekgenz.web.id` — cukup dibaca, tanpa tangkapan layar:**

1. Buka browser, ketik `apotekgenz.web.id` pada bilah alamat, lalu tekan Enter.
2. Muncul halaman **Masuk ke akun**. Isi **Username** dan **Password** sesuai peran Anda.
3. Tekan **Masuk**. Tombol berubah menjadi **Memeriksa...** sebentar.
4. Halaman berpindah otomatis: Pemilik/Admin ke **Dashboard**, Kasir ke **Transaksi penjualan**. Dari situ ikuti langkah di bagian 3, 4, atau 5.

Alamat publik dipakai setelah deploy. Sebelum itu, ketik `http://localhost:5173`; alurnya sama persis.

### 1.2 Akun yang dipakai

Tiga akun demo disiapkan supaya peran bisa dicoba satu per satu:

| Username | Peran   | Bisa melakukan                                                        | Tidak bisa                                              |
| -------- | ------- | --------------------------------------------------------------------- | ------------------------------------------------------- |
| `owner` | Pemilik | Semua menu Admin + laporan omzet, HPP, laba kotor, margin, ekspor     | —                                                       |
| `admin` | Admin   | Master data, penerimaan, stok & batch, riwayat, dashboard operasional | Melihat HPP/laba dan menu ekspor Pemilik                |
| `kasir` | Kasir   | Transaksi, struk, riwayat transaksi milik sendiri                     | Master data, stok, penerimaan, laporan laba, asisten AI |

Password demo default mengikuti role: `owner123`, `admin123`, dan `kasir123`. Nilainya bisa dioverride lewat `LOCAL_DEMO_OWNER_PASSWORD`, `LOCAL_DEMO_ADMIN_PASSWORD`, dan `LOCAL_DEMO_KASIR_PASSWORD` di `.env` lokal. Kalau Anda bagian tim dan perlu membuat/mengganti akun, ikuti bagian "Menjalankan lokal" di README utama.

> **Artinya:** kalimat di halaman login, _"Token hanya disimpan selama halaman ini terbuka. Gunakan akun lokal yang sudah disiapkan"_, bukan peringatan error. Sesi login memang sengaja tidak disimpan permanen di browser. Tutup tab atau refresh halaman login, maka perlu masuk lagi. Ini disengaja supaya komputer bersama tidak menyimpan akses.

### 1.3 Langkah masuk

1. Di halaman **Masuk ke akun**, isi **Username**, misalnya `kasir`.
2. Isi **Password** default sesuai role (`owner123`, `admin123`, atau `kasir123`).
3. Tekan tombol **Masuk**. Tombol berubah jadi **Memeriksa...** sebentar saat kredensial diverifikasi.
4. Setelah berhasil, layar langsung menampilkan menu sesuai peran. Kasir mendarat di **Transaksi penjualan**, Pemilik dan Admin di **Dashboard**.

![Halaman masuk ApotekSync AI](./gambar/01-login.png)
_Gambar 1. Halaman masuk. Dua kolom yang harus diisi dan tombol Masuk._

Di bagian atas area kerja ada tulisan status koneksi:

- **Pembaruan langsung tersambung** — koneksi ke pembaruan real-time aktif. Perubahan yang dibuat pengguna lain (misalnya Admin menambah obat) akan muncul tanpa refresh manual.
- **Menyambungkan pembaruan langsung...** — masih mencoba tersambung. Halaman tetap bisa dipakai; sebagai cadangan data juga diperbarui berkala tiap 5 detik.

Kalau yang muncul **Failed to fetch**, backend belum jalan atau alamat API belum sesuai. Ini bukan salah password. Cek koneksi dan pastikan layanan backend aktif.

---

## 2. Peta aplikasi

Menu di samping kiri berbeda menurut peran. Ini daftar lengkapnya supaya tidak bingung kalau menu teman berbeda dengan menu Anda.

| Menu              | Kasir                     | Admin             | Pemilik           | Fungsi singkat                                         |
| ----------------- | ------------------------- | ----------------- | ----------------- | ------------------------------------------------------ |
| Dashboard         | —                         | Ada               | Ada               | Admin: operasional bulan ini. Pemilik: omzet dan laba. |
| Penjualan         | —                         | Ada               | Ada               | Riwayat transaksi yang sudah tercatat.                 |
| Master data       | —                         | Ada               | Ada               | Kategori, pemasok, daftar obat, harga.                 |
| Penerimaan        | —                         | Ada               | Ada               | Catat barang datang per faktur dan batch.              |
| Stok & Batch      | —                         | Ada               | Ada               | Sisa stok, batch, expiry, opname.                      |
| Riwayat           | Riwayat penjualan sendiri | Riwayat aktivitas | Riwayat aktivitas | Jejak siapa melakukan apa dan kapan.                   |
| Transaksi         | Ada                       | —                 | —                 | Kasir membuat penjualan.                               |
| Struk             | Ada                       | —                 | —                 | Struk terakhir pada sesi kasir ini.                    |
| Tombol Asisten AI | —                         | —                 | Ada               | Tanya data operasional, non-klinis.                    |

Alur kerja keseluruhan begini:

**Admin** menyiapkan master data → **Admin** mencatat penerimaan (batch + expiry) → **Kasir** menjual → sistem memilih batch yang paling cepat kedaluwarsa → **Pemilik/Admin** memantau hasil dan stok → **Asisten AI** menjawab pertanyaan operasional berdasarkan data yang sudah ada.

Satu prinsip yang dipakai di seluruh aplikasi: angka jual, harga, dan stok dihitung ulang oleh backend saat transaksi disimpan. Tampilan hanya membantu memeriksa, bukan menentukan sendiri.

---

## 3. Panduan Kasir

Gunakan `kasir`. Setelah masuk, Anda langsung berada di menu **Transaksi**.

### 3.1 Mencari obat

![Tampilan transaksi kasir](./gambar/10-pos-kasir.png)
_Gambar 2. Menu Transaksi. Di kiri ada pencarian dan keranjang, di kanan ringkasan atau daftar langkah._

1. Di kolom **Cari obat**, ketik bagian nama obat, misalnya `paracetamol`.
2. Hasil langsung muncul tanpa menunggu tombol Cari—kolom ini memakai pencarian otomatis dengan jeda singkat agar salah ketik tetap toleran. Tombol **Cari** tetap ada kalau ingin memaksa pencarian ulang.
3. Klik nama obat di daftar hasil. Pilihan juga bisa diambil dari dropdown **Obat** di bawahnya.
4. Di dropdown **Obat**, tiap pilihan menampilkan nama dan harga jual, misalnya `Paracetamol 500 mg — Rp18.000`.
5. Isi **Jumlah**, lalu tekan **Tambah**.

Di sebelah kanan atas keterangan **Sinkron otomatis · terakhir 16:42:07** menunjukkan jam terakhir katalog diperbarui. Katalog juga diperbarui otomatis saat ada perubahan dari Admin, jadi daftar obat tidak perlu dicatat manual.

Kalau hasil kosong, pesannya: **"Tidak ada obat aktif yang cocok. Coba kata kunci lain atau hapus pencarian."** Artinya obat tidak ditemukan _atau_ obat tersebut sedang tidak aktif. Hubungi Admin bila obat memang harus tersedia.

### 3.2 Mengisi keranjang

Setelah ditekan **Tambah**, obat masuk ke tabel keranjang dengan kolom **Obat**, **Jumlah**, **Harga**, dan tombol **Hapus**.

- Jumlah bisa diubah langsung di kolom angka pada baris keranjang.
- Tombol **Hapus** mengeluarkan satu baris dari keranjang.
- Kalau obat yang sama ditambah lagi, jumlahnya digabung, bukan dibuat baris baru.
- Batas jumlah per jenis obat dalam satu transaksi adalah **100 unit**. Kalau dilampaui, muncul pesan **"Jumlah obat yang sama tidak boleh lebih dari 100 unit per transaksi."** Kurangi jumlah atau buat transaksi terpisah.

Saat keranjang kosong, tabel menampilkan **"Keranjang masih kosong."** di bawah tabel juga ada keterangan **"{jumlah} jenis obat · total final dihitung backend"**.

> **Catatan lapangan:** harga di keranjang berasal dari katalog, tetapi angka yang benar-benar dipakai adalah harga yang diverifikasi backend saat tombol **Validasi keranjang** ditekan. Kalau Admin baru saja mengubah harga, validasi akan memakai harga terbaru.

### 3.3 Validasi keranjang

Tekan **Validasi keranjang**. Tombol berubah jadi **Memvalidasi...** selama pemeriksaan.

Backend melakukan tiga hal sekaligus:

1. Memastikan obat masih aktif dan harga jualnya masih berlaku.
2. Memastikan stok mencukupi, termasuk memilih batch dengan tanggal kedaluwarsa terdekat yang masih boleh dijual (aturan FEFO).
3. Menghitung subtotal per item dan total transaksi.

Kalau berhasil, panel kanan berubah menjadi **Periksa total transaksi** berisi daftar item, subtotal, dan **Total** besar. Tombol **Simpan penjualan** muncul di bawahnya.

![Hasil validasi keranjang](./gambar/11-validasi-keranjang.png)
_Gambar 3. Panel kanan setelah validasi: rincian item, total, dan tombol Simpan penjualan._

Kalau gagal, panel kanan tetap menampilkan daftar **Langkah transaksi** dan pesan error muncul di atas halaman, misalnya stok tidak mencukupi. Perbaiki jumlah di keranjang lalu tekan validasi lagi.

### 3.4 Menyimpan penjualan

Tekan **Simpan penjualan**. Tombol berubah jadi **Menyimpan...**. Setelah berhasil:

- Pesan hijau muncul: **"Transaksi berhasil disimpan. Struk siap dicetak."**
- Keranjang kosong dan panel validasi hilang.
- Aplikasi otomatis membuka dialog cetak browser setelah sekitar 350 milidetik. Pilih printer atau **Simpan sebagai PDF** lalu tekan Cetak.
- Layar berpindah ke tab **Struk**.

Satu transaksi menyimpan penjualan, snapshot harga jual dan harga modal, pengurangan stok per batch, serta pergerakan stok dalam satu kesatuan. Tidak ada setengah penyimpanan.

> **Artinya catatan kecil di bawah tombol Simpan:** _"Jika request gagal karena koneksi, coba lagi tanpa mengubah keranjang agar Idempotency-Key tetap sama."_ Koneksi internet bisa putus setelah tombol ditekan, sehingga Anda tidak tahu apakah transaksi sudah tersimpan. Aplikasi menyimpan kunci unik untuk transaksi tersebut. Menekan tombol lagi dengan keranjang yang sama memakai kunci yang sama, jadi backend mengenali transaksi yang sudah ada dan tidak membuat duplikat. **Jangan mengubah jumlah atau menambah obat sebelum mencoba ulang.**

Kalau dialog cetak tidak muncul, cek pengaturan browser yang memblokir pop-up, lalu buka menu **Struk** dan gunakan tombol cetak di sana (tombol browser `Ctrl+P` juga bisa).

### 3.5 Struk

Menu **Struk** menampilkan struk transaksi terakhir pada sesi kasir ini. Kalau belum ada transaksi, panel bertuliskan **"Belum ada struk"** dan **"Simpan transaksi terlebih dahulu; struk terbaru akan tampil di sini."**

Struk yang tampil berisi nama apotek, nomor transaksi, daftar obat, jumlah, harga, dan total. Tombol **Transaksi baru** mengosongkan layar untuk pelanggan berikutnya.

### 3.6 Riwayat Kasir

Menu **Riwayat** menampilkan daftar transaksi yang **Anda sendiri** catat. Kasir tidak melihat transaksi rekan kerja, dan tidak melihat kolom harga modal/HPP. Untuk melihat transaksi seluruh apotek, gunakan akun Pemilik atau Admin di menu **Penjualan**.

### 3.7 Arti pesan di layar Kasir

| Pesan                                                      | Artinya                                                 | Yang dilakukan                     |
| ---------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------- |
| `Memeriksa...` (tombol Masuk)                              | Kredensial sedang diverifikasi                          | Tunggu sebentar                    |
| `Memuat katalog obat...`                                   | Daftar obat sedang diambil dari backend                 | Tunggu sebelum memilih obat        |
| `Sinkron otomatis · terakhir HH:MM:SS`                     | Katalog sudah diperbarui pada jam itu                   | Tidak perlu refresh                |
| `Tidak ada obat aktif yang cocok...`                       | Nama tidak cocok atau obat nonaktif                     | Coba kata kunci lain / tanya Admin |
| `Jumlah obat yang sama tidak boleh lebih dari 100 unit...` | Batas per jenis obat terlampaui                         | Kurangi atau pisah transaksi       |
| `Memvalidasi...`                                           | Backend sedang cek harga dan stok                       | Tunggu sampai panel total muncul   |
| `Menyimpan...`                                             | Transaksi sedang ditulis ke database                    | Jangan tutup halaman               |
| `Transaksi berhasil disimpan. Struk siap dicetak.`         | Transaksi sah, stok sudah berkurang                     | Cetak atau simpan struk            |
| `Gagal memperbarui katalog: ...`                           | Katalog gagal dimuat, transaksi lama tetap bisa dilihat | Cek koneksi lalu muat ulang        |

---

## 4. Panduan Admin

Gunakan `admin`. Menu yang dipakai: **Dashboard**, **Penjualan**, **Master data**, **Penerimaan**, **Stok & Batch**, dan **Riwayat**.

### 4.1 Dashboard Admin

![Dashboard Admin](./gambar/09-dashboard-admin.png)
_Gambar 4. Dashboard Admin: ringkasan bulan berjalan, rekomendasi restock, aktivitas, dan batch expiry._

Halaman ini menampilkan:

- **Omzet bulan ini** — total penjualan dari awal bulan sampai hari ini, hanya transaksi selesai.
- **Transaksi** — jumlah transaksi selesai pada rentang yang sama.
- **Unit terjual** — total Unit obat yang keluar melalui penjualan.
- **Perlu perhatian batch** — jumlah batch dalam 30 hari ke depan. Kalau ada yang sudah lewat, keterangannya berubah jadi **"{n} sudah kedaluwarsa"**.

Di bawahnya ada kartu **Restock** (obat yang perlu dipesan ulang), **Aktivitas** (jejak tindakan terbaru), dan daftar **Batch mendekati kedaluwarsa** yang menampilkan maksimal enam baris. Kalau lebih dari enam, ada keterangan **"+{n} batch lain di menu Stok & Batch."**

Data diperbarui otomatis setiap 5 detik dan ditandai dengan **Sinkron otomatis · terakhir HH:MM:SS**.

> **Artinya batas akses:** di sidebar Admin ada keterangan _"Kelola master, stok, dan penerimaan. Data laba & analitik margin tetap khusus Pemilik."_ Ini bukan error. HPP, laba kotor, dan margin memang sengaja disembunyikan dari Admin.

### 4.2 Master data

![Menu Master data](./gambar/05-master-data.png)
_Gambar 5. Master data berisi kategori, pemasok, dan daftar obat._

Menu ini dipakai sekali saat awal dan saat ada perubahan data. Urutan yang paling rapi:

1. **Kategori** — isi nama kategori lalu tekan tombol tambah. Pesan sukses: **"Kategori berhasil ditambahkan."** Nama kategori bisa diedit langsung dari baris yang ada; pesan suksesnya **"Kategori berhasil diperbarui."**
2. **Pemasok** — isi nama pemasok. Centang **Aktif** bila pemasok masih dipakai. Pesan sukses: **"Pemasok berhasil ditambahkan."** atau **"Pemasok berhasil diperbarui."** Pemasok yang tidak aktif tidak muncul di form penerimaan.
3. **Obat** — isi kategori, nama obat, unit (misalnya `tablet`, `botol`, `tube`), dan harga jual. Tekan tombol tambah obat. Pesan sukses: **"Obat berhasil ditambahkan."**

Kolom pencarian obat memakai pencarian otomatis. Halaman menampilkan **Halaman {n} · {total} obat** dengan tombol **Sebelumnya** dan **Berikutnya**.

#### Mengubah harga jual

Ada dua jalur:

- Lewat tombol **Ubah harga** pada baris obat: isi harga baru dan **Alasan**, lalu simpan. Pesan sukses: **"Harga berhasil diperbarui."**
- Lewat tombol **Ubah** pada baris obat: jika harga diubah, kolom **Alasan** ikut muncul dan wajib diisi. Pesan sukses: **"Data obat dan harga berhasil diperbarui."**

Kalau alasan dikosongkan saat harga berubah, muncul **"Alasan wajib diisi saat mengubah harga jual."** Alasan ini bukan formalitas—riwayat harga dipakai saat audit menelusuri kenapa harga berubah.

Tombol **Riwayat harga** menampilkan daftar perubahan harga beserta waktu dan alasannya. Perubahan harga yang baru saja disimpan langsung muncul di panel ini.

Obat bisa dinonaktifkan lewat kolom **Aktif** pada form ubah. Obat nonaktif tidak muncul di katalog Kasir, tetapi riwayat transaksi lama tetap terbaca.

### 4.3 Penerimaan barang

![Menu Penerimaan](./gambar/06-penerimaan.png)
_Gambar 6. Form penerimaan per faktur. Satu faktur boleh berisi banyak item dan batch._

Lakukan ini setiap kali barang datang dari pemasok:

1. Buka **Penerimaan**.
2. Pilih **Pemasok** yang aktif.
3. Isi **Nomor faktur** sesuai nota pemasok.
4. Isi baris item pertama:
   - **Obat** — pilih dari master data.
   - **No. batch** — kode batch yang tercetak di kemasan. Jangan diisi asal-asalan, karena batch dipakai untuk menelusuri barang saat ada masalah.
   - **Qty** — jumlah yang diterima.
   - **Modal/unit (Rp)** — harga modal per unit termasuk PPN 11% sesuai data yang dipakai apotek.
   - **Kedaluwarsa** — tanggal expiry pada kemasan.
5. Kalau faktur berisi lebih dari satu item atau batch, tekan **+ Tambah item** untuk menambah baris. Tekan **x** di ujung baris untuk membuang baris yang salah (minimal satu baris harus tersisa).
6. Tekan **Simpan penerimaan**.

Pesan sukses: **"Penerimaan dan pergerakan stok berhasil dicatat."** Stok langsung bertambah, tanggal expiry masuk ke daftar pantauan, dan tindakan tercatat di audit.

Di bawah form ada **Riwayat penerimaan** berisi Waktu, Faktur, Pemasok, Item, Total qty, dan Dicatat oleh. Klik baris faktur untuk melihat detail item dan batch. Tombol **Muat ulang** menyegarkan daftar.

Kalau pesan **"Penerimaan tersimpan, tetapi data tampilan gagal diperbarui: ..."** muncul, data sudah aman di database; yang gagal hanya penyegaran tampilan. Tekan **Muat ulang** atau pindah menu lalu kembali.

> **Catatan lapangan:** jangan menggabungkan dua faktur berbeda dalam satu simpanan. Satu kali simpan = satu faktur. Kalau ada dua nota, buat dua penerimaan.

### 4.4 Stok & Batch

![Menu Stok & Batch](./gambar/07-stok-batch.png)
_Gambar 7. Stok per obat, rincian batch, dan daftar batch mendekati expiry._

Tabel **Stok obat dan batch** menampilkan:

- **Obat** dan **Kategori**.
- **Stok total** dalam unit obat tersebut.
- **Batch / sisa / expiry**, misalnya `B2405A: 42 tablet · 2026-08-31`.
- Label **EXPIRED** ditambahkan di batch yang sudah lewat tanggalnya. Batch seperti ini tidak dipakai saat penjualan.
- **Belum ada stok batch** berarti obat sudah terdaftar tapi belum pernah diterima.

Tombol **Perbarui stok** memuat ulang data dari backend. Kolom **Cari obat** mencari berdasarkan nama.

Bagian **Batch mendekati atau melewati expiry** memakai kolom **Dalam (hari)**—nilai awal 30—lalu tekan **Perbarui**. Isi 0 untuk melihat yang sudah lewat, 90 untuk melihat tiga bulan ke depan. Nilai dibatasi 0–365 hari. Status yang muncul:

- **Perlu dipantau** — belum expired, tapi dalam rentang yang dipilih.
- **Expired** — sudah lewat tanggal kedaluwarsa.
- **Tidak ada batch pada rentang yang dipilih.** — tidak ada temuan, ini kabar baik.

#### Opname / penyesuaian stok

Kalau hasil hitung fisik rak berbeda dengan angka sistem:

1. Di menu **Stok & Batch**, tekan tombol **Catat opname** (tersedia di area pergerakan stok).
2. Pilih **Batch** yang sesuai. Dropdown menampilkan stok sistem, misalnya `Paracetamol 500 mg — B2405A (sistem: 42)`.
3. Isi **Jumlah fisik (qty sebenarnya)** hasil hitungan lapangan.
4. Isi **Alasan (wajib)**, misalnya `selisih hitung fisik rak A`.
5. Tekan **Simpan opname**.

Pesan suksesnya berbentuk: **"Opname tersimpan. Stok B2405A: 42 → 40 (delta -2)."** Selisihnya tercatat sebagai pergerakan stok sekaligus audit. Alasan tidak boleh kosong supaya selisih bisa ditelusuri kemudian.

### 4.5 Penjualan dan Riwayat

Menu **Penjualan** menampilkan riwayat transaksi seluruh apotek dengan halaman. Klik salah satu baris untuk melihat rincian: nomor transaksi, waktu, kasir, obat, jumlah, harga, dan total. Admin tidak melihat harga modal/HPP di sini.

Menu **Riwayat** menampilkan **Riwayat aktivitas**: jejak audit tindakan penting—siapa, kapan, dan apa yang dilakukan. Gunakan ini kalau ada selisih stok atau perubahan harga yang perlu ditelusuri.

![Riwayat aktivitas](./gambar/08-riwayat.png)
_Gambar 8. Riwayat aktivitas dipakai untuk menelusuri siapa melakukan perubahan._

### 4.6 Arti pesan di layar Admin

| Pesan                                                                                             | Artinya                                     | Yang dilakukan                              |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------- |
| `Kategori berhasil ditambahkan.` / `Pemasok berhasil ditambahkan.` / `Obat berhasil ditambahkan.` | Master data tersimpan                       | Lanjut ke data berikutnya                   |
| `Alasan wajib diisi saat mengubah harga jual.`                                                    | Harga berubah tanpa keterangan              | Isi kolom Alasan                            |
| `Penerimaan dan pergerakan stok berhasil dicatat.`                                                | Barang masuk, stok bertambah                | Cek Stok & Batch bila perlu                 |
| `Penerimaan tersimpan, tetapi data tampilan gagal diperbarui: ...`                                | Data aman, tampilan gagal refresh           | Tekan Muat ulang                            |
| `EXPIRED`                                                                                         | Batch sudah lewat expiry                    | Jangan dijual; cek Stok & Batch             |
| `Perlu dipantau`                                                                                  | Expiry dekat tapi belum lewat               | Prioritaskan penjualan / rencanakan restock |
| `Tidak ada batch pada rentang yang dipilih.`                                                      | Tidak ada batch dalam rentang hari tersebut | Ubah angka hari bila perlu                  |
| `Opname tersimpan. Stok X: A → B (delta C).`                                                      | Penyesuaian sudah tercatat                  | Cek stok fisik berikutnya                   |
| `Pembaruan langsung tersambung`                                                                   | Data akan ikut berubah otomatis             | Tidak perlu refresh manual                  |

---

## 5. Panduan Pemilik

Gunakan `owner`. Pemilik melihat semua menu Admin, ditambah laporan omzet/HPP/laba/margin dan tombol Asisten AI di pojok kanan bawah.

### 5.1 Dashboard Pemilik

![Dashboard Pemilik](./gambar/02-dashboard-pemilik.png)
_Gambar 9. Dashboard Pemilik dengan filter periode, ringkasan keuangan, grafik omzet bulanan, dan aktivitas._

Bagian atas berisi **Filter grafik & laporan**:

1. **Tampilan** — pilih **Satu tahun penuh** atau **Rentang bulan**.
2. **Tahun** — muncul saat pilihan satu tahun. Tahun tidak boleh lebih dari tahun berjalan.
3. **Bulan awal** dan **Bulan akhir** — muncul saat pilihan rentang bulan. Keduanya tidak boleh melebihi bulan berjalan.
4. Tekan **Terapkan filter**.

Bila rentang lebih dari 60 bulan, muncul **"Rentang laporan maksimal 5 tahun agar grafik tetap mudah dibaca."** Persempit rentang.

Ringkasan yang ditampilkan:

- **Omzet** — total penjualan.
- **HPP** — harga pokok penjualan; sudah termasuk PPN 11% sesuai data apotek.
- **Laba kotor** — omzet dikurangi HPP.
- **Margin** — rasio laba kotor terhadap omzet. Kalau omzet nol, marginnya ditampilkan kosong (`null`), bukan 0%.

Grafik menampilkan omzet per bulan. Bulan yang tidak ada transaksinya tetap ditampilkan dengan nilai nol supaya urutan bulan tidak putus. Ada penanda **bulan dengan omzet tertinggi** untuk memudahkan membaca tren.

Angka di dashboard hanya menghitung transaksi **selesai**, memakai waktu Asia/Jakarta, dan rentang tanggal inklusif. Baris data contoh yang diberi label `[SINTETIS]` ikut dihitung dan tetap ditandai sebagai data sintetis pada keterangan sumber (`dataSource`: `synthetic`, `operational`, `mixed`, atau `empty`). Jadi, sebelum dipresentasikan sebagai data nyata, periksa dulu keterangan sumbernya.

### 5.2 Ekspor laporan

Tombol **Unduh Excel** dan **Cetak / PDF** ada di sebelah kanan filter.

1. Terapkan dulu periode yang diinginkan. Kalau belum, kedua tombol dinonaktifkan dan muncul pesan **"Terapkan pilihan periode terlebih dahulu sebelum mengekspor."**
2. Tekan **Unduh Excel**. Setelah selesai muncul **"File {nama} berhasil disiapkan. Periksa folder unduhan browser."** File berisi dua bagian: ringkasan omzet dan pembukuan harian bergaya apotek.
3. Untuk PDF, tekan **Cetak / PDF**, lalu pada dialog browser pilih **Simpan sebagai PDF**. Keterangan di halaman juga mengingatkan: _"Excel berisi ringkasan omzet + pembukuan harian. Untuk PDF, pilih 'Simpan sebagai PDF' pada dialog cetak."_

Dashboard diperbarui otomatis tiap 5 detik. Kalau koneksi terganggu, muncul **"Gagal memperbarui dashboard: ..."**—angka yang terakhir berhasil dimuat tetap tampil, jangan langsung dianggap angka terbaru.

### 5.3 Insight Data Science

Menu insight tersedia di backend (`/insights/top-selling`, `/insights/forecast`, `/insights/restock-recommendations`), tetapi hasilnya baru muncul setelah tabel analitik diisi oleh pipeline Data Science. Selama tabel kosong, jawaban berbentuk `{"available": false}`.

> **Artinya:** `available: false` **bukan error**. Itu cara sistem mengatakan "data analitik belum tersedia". Gunakan dashboard dan riwayat transaksi untuk angka operasional sampai pipeline selesai dijalankan.

Perbandingan singkat:

| Aspek                     | Dashboard Admin            | Dashboard Pemilik            |
| ------------------------- | -------------------------- | ---------------------------- |
| Fokus                     | Operasional bulan berjalan | Kinerja keuangan per periode |
| Omzet                     | Ada                        | Ada                          |
| HPP / laba kotor / margin | Tidak ditampilkan          | Ditampilkan                  |
| Filter tahun / rentang    | Tidak ada                  | Ada, maksimal 60 bulan       |
| Ekspor Excel / PDF        | Tidak ada                  | Ada                          |
| Asisten AI                | Tidak ada                  | Ada                          |

---

## 6. Asisten AI (Pemilik)

Tombol bundar **Buka asisten AI** ada di pojok kanan bawah. Tombol ini hanya muncul untuk Pemilik.

### 6.1 Langkah bertanya

1. Tekan tombol **Buka asisten AI**. Panel kecil terbuka dengan sapaan: _"Halo! Saya asisten operasional ApotekSync. Tanyakan stok, penjualan, atau saran obat — saya jawab berdasarkan data sistem."_
2. Pilih salah satu pertanyaan cepat:
   - **Ringkas penjualan hari ini**
   - **Obat apa yang perlu dipesan?**
   - **Batch mana yang hampir kedaluwarsa?**

   Atau ketik sendiri di kolom **Tanya stok, omzet, atau expiry...** lalu tekan tombol kirim.

3. Jawaban muncul di panel dengan format teks yang rapi. Kalau ada tabel atau daftar, tampilannya dibaca seperti catatan, bukan angka mentah.

![Asisten AI menjawab ringkasan penjualan](./gambar/03-asisten-ai.png)
_Gambar 10. Asisten AI menjawab pertanyaan cepat "Ringkas penjualan hari ini"._

Di bawah kolom input tertulis: **"Non-klinis. Jawaban berbasis data sistem, bukan diagnosis/dosis."** Kalimat itu batas produk, bukan disclaimer formalitas. Asisten tidak boleh dipakai untuk menentukan obat, dosis, atau terapi pasien.

### 6.2 Contoh pertanyaan

| Bisa ditanyakan                   | Kenapa bisa                          |
| --------------------------------- | ------------------------------------ |
| `Obat apa yang perlu dipesan?`    | Dataset rekomendasi restock tersedia |
| `Ringkas penjualan bulan ini`     | Data transaksi operasional tersedia  |
| `Obat terlaris bulan ini apa?`    | Daftar produk terlaris tersedia      |
| `Tren penjualan 3 bulan terakhir` | Data tren penjualan tersedia         |

| Sebaiknya tidak ditanyakan         | Respons yang muncul                                                      |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `Dosis paracetamol untuk anak?`    | `unsupported` / `out_of_scope` — asisten menolak karena menyangkut dosis |
| `Obat apa yang cocok untuk demam?` | `unsupported` — menyangkut terapi                                        |
| `Analisis laba tahun depan?`       | Bisa jadi `not_implemented` kalau jenis analisis belum tersedia          |

### 6.3 Arti status jawaban AI

| Status yang ditampilkan            | Pesan yang tampil di panel                                                                    | Artinya                                           | Yang dilakukan                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| `success`                          | Isi jawaban langsung                                                                          | Pertanyaan dipahami dan data tersedia             | Baca jawaban, tetap cek angka penting di dashboard |
| `unsupported` / `out_of_scope`     | _"Maaf, saya hanya membantu pertanyaan operasional apotek, bukan diagnosis atau dosis obat."_ | Pertanyaan di luar batas                          | Tanya hal operasional saja                         |
| `clarification` / `low_confidence` | _"Saya kurang yakin. Coba pertanyaan yang lebih spesifik ya."_                                | Maksud pertanyaan belum jelas                     | Sertakan periode atau nama obat                    |
| `not_implemented`                  | _"Fitur untuk pertanyaan tersebut belum tersedia."_                                           | Jenis analisis belum dibuat                       | Pakai laporan yang tersedia                        |
| `service_unavailable`              | _"Layanan asisten AI sedang tidak dapat dihubungi. Coba lagi nanti."_                         | Service FastAPI belum jalan / belum dikonfigurasi | Cek `AI_SERVICE_URL` atau status container         |
| `timeout`                          | _"Layanan analisis sedang sibuk, coba lagi sebentar."_                                        | Proses lebih dari 15 detik                        | Ulangi beberapa saat kemudian                      |
| `empty_data`                       | _"Data yang dibutuhkan belum tersedia."_                                                      | Tabel analitik masih kosong                       | Jalankan pipeline Data Science                     |
| `error`                            | _"Terjadi kesalahan saat memproses pertanyaan."_                                              | Gangguan umum                                     | Coba lagi; kalau terus muncul, lapor ke tim        |

Asisten tidak pernah dipakai sebagai sumber angka utama. Kalau jawaban dan dashboard berbeda, pakai angka dari dashboard/riwayat transaksi.

---

## 7. Arti pesan yang sering muncul

Kumpulan pesan lintas peran supaya mudah dicari cepat:

| Teks di layar                                      | Arti sederhana                                                |
| -------------------------------------------------- | ------------------------------------------------------------- |
| `Pembaruan langsung tersambung`                    | Koneksi data real-time aktif                                  |
| `Menyambungkan pembaruan langsung...`              | Masih mencari koneksi; data cadangan tiap 5 detik tetap jalan |
| `Sinkron otomatis · terakhir HH:MM:SS`             | Jam terakhir data dimuat ulang                                |
| `Memuat data...` / `Memuat ringkasan penjualan...` | Permintaan data masih berjalan                                |
| `Failed to fetch`                                  | Backend tidak dapat dihubungi                                 |
| `EXPIRED`                                          | Batch lewat expiry dan tidak dipakai penjualan                |
| `Perlu dipantau` / `Kedaluwarsa`                   | Expiry dekat / sudah lewat                                    |
| `[SINTETIS]`                                       | Data contoh, bukan transaksi asli apotek                      |
| `dataSource: mixed`                                | Laporan memuat data asli dan data contoh sekaligus            |
| `available: false`                                 | Insight belum punya data, bukan error                         |
| `service_unavailable`                              | Layanan AI belum aktif                                        |
| `null` pada margin                                 | Omzet nol, jadi rasio tidak dihitung                          |
| `Halaman {n} · {total} ...`                        | Posisi halaman dan jumlah total data                          |
| `Sebelumnya` / `Berikutnya`                        | Navigasi halaman                                              |

---

## 8. Masalah umum dan solusinya

| Gejala                                          | Penyebab paling sering                              | Solusi                                                        |
| ----------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------- |
| Halaman login muncul `Failed to fetch`          | Backend belum berjalan atau port berbeda            | Pastikan backend aktif dan `VITE_API_BASE_URL` sesuai         |
| Tombol Masuk terus `Memeriksa...`               | Permintaan login menggantung                        | Cek koneksi, muat ulang halaman                               |
| Daftar obat kosong di Kasir                     | Master data belum diisi / obat nonaktif             | Minta Admin mengisi master data dan mengaktifkan obat         |
| Harga di struk beda dari katalog                | Admin mengubah harga setelah keranjang disusun      | Tekan **Validasi keranjang** lagi sebelum simpan              |
| Dialog cetak tidak muncul                       | Browser memblokir pop-up                            | Buka menu **Struk**, tekan `Ctrl+P`, pilih Simpan sebagai PDF |
| Stok tidak bertambah setelah penerimaan         | Tampilan gagal refresh                              | Tekan **Perbarui stok** atau **Muat ulang**                   |
| Insight menampilkan `available: false`          | Tabel analitik kosong                               | Jalankan pipeline Data Science; ini bukan error               |
| Asisten AI menjawab `service_unavailable`       | `AI_SERVICE_URL` kosong / service mati              | Cek konfigurasi dan container AI service                      |
| Angka dashboard terasa lama                     | Polling 5 detik belum sempat jalan                  | Tunggu sebentar, perhatikan jam pada `Sinkron otomatis`       |
| Tampilan berubah sendiri saat Anda membuka menu | Pembaruan langsung (SSE) dari perubahan Admin/Kasir | Normal; data memang disinkronkan otomatis                     |

---

## 9. Batasan dan keamanan

1. **Jangan memasukkan identitas pasien atau informasi resep.** Aplikasi ini hanya untuk data operasional: omzet, stok, batch, dan transaksi.
2. **Password dan token tidak boleh dibagikan bebas.** Password demo disimpan di `.env` lokal, bukan di panduan atau source control.
3. **Asisten AI bukan tenaga medis.** Tidak menjawab dosis, diagnosis, atau terapi. Jika ada pertanyaan klinis, arahkan ke apoteker.
4. **Angka sintetis harus diberi label.** Data contoh tetap ditandai `[SINTETIS]` dan `is_synthetic=true`. Jangan disajikan sebagai perilaku nyata Apotek Gen Z tanpa keterangan.
5. **Skema database masih kontrak sementara.** Sebelum dipakai lintas cabang atau production, struktur migration perlu ditinjau tim.
6. **Transaksi tidak bisa dibatalkan lewat aplikasi.** Pembatalan penjualan masuk deviasi final pasca-audit. Kalau ada transaksi salah, lapor ke Pemilik/Admin untuk penanganan sesuai prosedur apotek.
7. **Kasir tidak melihat HPP.** Ini batas akses yang disengaja, bukan bug tampilan.

---

## 10. Tautan dan lampiran

### Tautan langsung

- [PDF panduan (dokumen guideline)](./Panduan-Penggunaan-ApotekSync-AI.pdf)
- [Versi HTML untuk cetak ulang](./panduan.html)
- [README utama — bagian Panduan penggunaan](../README.md#panduan-penggunaan-tautan-langsung)
- [Repositori proyek](https://github.com/CIFITNIKS/apotek-sync-ai)
- [Panduan dalam repositori (branch `dev`)](https://github.com/CIFITNIKS/apotek-sync-ai/blob/dev/docs/panduan-penggunaan/README.md)
- [PDF langsung dari repositori (branch `dev`)](https://github.com/CIFITNIKS/apotek-sync-ai/raw/dev/docs/panduan-penggunaan/Panduan-Penggunaan-ApotekSync-AI.pdf)
- Alamat demo publik: `apotekgenz.web.id`
- Akses lokal: `http://localhost:5173`

### Alamat layanan lokal

| Layanan                | Alamat                                   |
| ---------------------- | ---------------------------------------- |
| Frontend               | `http://localhost:5173`                  |
| Backend API            | `http://localhost:4100/api/v1`           |
| Data Science API       | `http://localhost:8101/api/v1/ds/health` |
| Dashboard Data Science | `http://localhost:8501`                  |
| AI Service             | `http://localhost:8100/health`           |

### Daftar tombol penting

| Tombol             | Fungsi                                                  |
| ------------------ | ------------------------------------------------------- |
| Masuk              | Memverifikasi username dan password                     |
| Keluar             | Mengakhiri sesi; token tidak disimpan permanen          |
| Cari               | Memaksa pencarian ulang pada kolom yang sedang dipakai  |
| Tambah             | Memasukkan obat ke keranjang atau baris item penerimaan |
| + Tambah item      | Menambah baris pada faktur penerimaan                   |
| Validasi keranjang | Cek harga, stok, dan hitung total sebelum menyimpan     |
| Simpan penjualan   | Menyimpan transaksi, mengurangi stok, menyiapkan struk  |
| Simpan penerimaan  | Menyimpan faktur, batch, dan pergerakan stok            |
| Simpan opname      | Menyesuaikan stok sesuai hitungan fisik                 |
| Perbarui stok      | Memuat ulang ringkasan stok dari backend                |
| Perbarui           | Memuat ulang daftar expiry sesuai jumlah hari           |
| Terapkan filter    | Memuat ringkasan sesuai periode yang dipilih            |
| Unduh Excel        | Menyiapkan workbook omzet + pembukuan                   |
| Cetak / PDF        | Membuka dialog cetak browser                            |
| Buka asisten AI    | Membuka panel tanya jawab operasional                   |

### Glosarium singkat

| Istilah                  | Arti                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------- |
| **Batch**                | Kelompok barang dari satu produksi, punya nomor dan tanggal expiry sendiri         |
| **FEFO**                 | _First Expired, First Out_ — batch yang paling cepat kedaluwarsa dijual lebih dulu |
| **Expiry / kedaluwarsa** | Tanggal batas pakai/jual yang tercantum di kemasan                                 |
| **Opname**               | Hitung fisik stok dan menyesuaikan angka sistem bila ada selisih                   |
| **Omzet**                | Total nilai penjualan                                                              |
| **HPP**                  | Harga pokok penjualan, modal barang yang terjual                                   |
| **Laba kotor**           | Omzet dikurangi HPP                                                                |
| **Margin**               | Laba kotor dibagi omzet, dinyatakan sebagai rasio                                  |
| **Idempotency-Key**      | Kunci unik agar transaksi yang dikirim ulang tidak dobel                           |
| **SSE**                  | _Server-Sent Events_, kanal pembaruan data langsung dari backend                   |
| **Audit**                | Catatan jejak tindakan: siapa, kapan, apa                                          |
| **Sintetis**             | Data contoh untuk pengujian, bukan transaksi asli                                  |
| **Non-klinis**           | Tidak berkaitan dengan diagnosis, terapi, atau dosis                               |

---

Dokumen ini dibuat untuk kebutuhan pendampingan penggunaan produk Asah 2026. Kalau ada langkah yang tersangkut saat demo, catat pesan persisnya di layar dan sertakan jam kejadian—itu membantu tim menelusuri lewat riwayat aktivitas.
