# Data Dictionary — ApotekSync AI (Data Science)

Sumber: data primer Apotek Gen Z (periode 24 Mei – 30 Nov 2026). Semua nilai uang dalam Rupiah.

## `penjualan_harian.csv`
1 baris = 1 obat x 1 tanggal. Sumber: sheet bulanan Gen_Z_Punya.xlsx.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `tanggal` | datetime64[ns] | Tanggal transaksi (ditentukan dari urutan kolom, bukan teks header) | 0.0 | 2026-05-24 00:00:00 |
| `periode` | object | Periode data, format YYYY-MM (dari sheet bulanan asal) | 0.0 | 2026-05 |
| `nama_key` | object | Kunci nama obat yang sudah dinormalisasi (dipakai untuk join antar tabel) | 0.0 | abocath 20g |
| `nama_obat` | object | Nama obat dengan penulisan baku (Kapital Tiap Kata, ukuran "500 mg", isi kemasan "(isi 100)") | 0.0 | Abocath 20G (Infus) |
| `satuan` | object | Satuan jual baku (strip, botol, box, pcs, tube, ...) | 1.5 | pcs |
| `harga_jual` | float64 | Harga jual per satuan (Rp). Harga kosong diisi harga bulan lain untuk obat yang sama | 0.1 | 12000.0 |
| `harga_tercatat` | float64 | Harga jual persis seperti tertulis di sheet bulan itu (kosong jika tidak diisi). Dipakai model | 2.5 | 12000.0 |
| `stok_awal_bulan` | float64 | Stok di awal bulan (unit) | 0.0 | 50.0 |
| `restock_bulan` | float64 | Total barang masuk bulan itu, kolom T1-T4 (unit; ada mulai Juli) | 0.0 | 0.0 |
| `terjual` | float64 | Unit terjual hari itu (kosong = 0) | 0.0 | 0.0 |
| `sisa_stok` | float64 | Sisa stok di akhir hari menurut catatan (unit) | 0.0 | 50.0 |
| `pemasukan` | float64 | Pemasukan dari obat itu hari itu, seperti tertulis di Excel (Rp) | 0.0 | 0.0 |
| `pemasukan_hitung` | float64 | terjual x harga_jual (Rp) | 0.1 | 0.0 |
| `flag_pemasukan_beda` | bool | True jika pemasukan tertulis != terjual x harga (salah input) | 0.0 | False |
| `flag_stok_negatif` | bool | True jika sisa stok tercatat < 0 (perlu dicek saat opname) | 0.0 | False |
| `bentuk_sediaan` | object | Kelompok produk (rule-based dari nama; bukan golongan obat) | 0.0 | Alat Kesehatan |

## `rekap_kas_harian.csv`
1 baris = 1 hari buka. Sumber: blok rekap kas di bawah sheet bulanan.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `tanggal` | datetime64[ns] | Tanggal | 0.0 | 2026-05-24 00:00:00 |
| `periode` | object | Periode data, format YYYY-MM | 0.0 | 2026-05 |
| `pemasukan_rinci` | int64 | Total Pemasukan Harian = jumlah pemasukan yang dirinci per obat (Rp) | 0.0 | 156000 |
| `pengeluaran` | float64 | Pengeluaran operasional hari itu (Rp) | 0.0 | 0.0 |
| `tambahan` | float64 | Pemasukan yang TIDAK dirinci per obat (Rp) | 0.0 | 4000.0 |
| `tf` | float64 | Pembayaran via transfer (Rp; tidak tersedia di semua bulan) | 35.1 | 0.0 |
| `tunai` | float64 | Pembayaran tunai (Rp; tidak tersedia di semua bulan) | 4.2 | 350000.0 |
| `omzet_kotor` | float64 | pemasukan_rinci + tambahan (Rp) | 0.0 | 160000.0 |
| `omzet_bersih` | float64 | omzet_kotor - pengeluaran (Rp); totalnya per bulan = "Omset Perbulan" di Excel | 0.0 | 160000.0 |

## `stok_bulanan.csv`
1 baris = 1 obat x 1 bulan. Turunan dari penjualan_harian.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `periode` | object | Periode data, format YYYY-MM | 0.0 | 2026-05 |
| `nama_key` | object | Kunci nama obat | 0.0 | abocath 20g |
| `nama_obat` | object | Nama obat (penulisan baku) | 0.0 | Abocath 20G (Infus) |
| `satuan` | object | Satuan baku | 1.4 | pcs |
| `harga_jual` | float64 | Harga jual per satuan (Rp) | 0.2 | 12000.0 |
| `stok_awal` | float64 | Stok awal bulan (unit) | 0.0 | 50.0 |
| `restock` | float64 | Barang masuk bulan itu (unit) | 0.0 | 0.0 |
| `terjual` | float64 | Total unit terjual bulan itu | 0.0 | 0.0 |
| `stok_akhir` | float64 | Sisa stok di hari terakhir bulan itu (unit) | 0.0 | 50.0 |

## `master_harga.csv`
1 baris = 1 obat. Sumber: sheet Price List Obat & Stock.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `nama_key` | object | Kunci nama obat | 0.0 | acetylsisteine 200 mg |
| `nama_obat` | object | Nama obat (penulisan baku, sama dengan penjualan_harian) | 0.0 | Acetylsisteine 200 mg |
| `modal_plus_ppn` | float64 | Harga modal per satuan + PPN 11% (Rp) | 0.2 | 9990.0 |
| `harga_margin_kebijakan` | float64 | Harga sesuai kebijakan margin (modal+PPN x 1,3) (Rp) | 0.5 | 12987.000000000002 |
| `harga_jual` | float64 | Harga jual di daftar harga (Rp) | 8.5 | 14000.0 |
| `satuan` | object | Satuan baku | 0.7 | strip |
| `harga_modal_satuan` | float64 | Harga modal per satuan sebelum PPN (Rp) | 0.7 | 9000.0 |
| `isi_per_box` | float64 | Jumlah satuan dalam 1 box | 0.7 | 10.0 |
| `margin_%` | float64 | (harga_jual / modal_plus_ppn - 1) x 100 | 8.5 | 40.14014014014013 |

## `pembelian_pbf.csv`
1 baris = 1 item pesanan. Sumber: Belanja_Obat.xlsx sheet "Orderan Fix (11-06-26)".

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `pbf` | object | Kode PBF pemasok (GSM, BSP, HMI, ...) | 0.0 | BSP |
| `nama_pesanan` | object | Nama obat di katalog PBF (penulisan baku) | 0.0 | Forumen |
| `jumlah_pesanan` | float64 | Jumlah yang dipesan (satuan pesan, mis. box) | 0.0 | 1.0 |
| `jumlah_satuan` | float64 | Jumlah dalam satuan jual | 0.2 | 1.0 |
| `harga_pesanan` | float64 | Harga per satuan pesan (Rp) | 0.2 | 30350.0 |
| `harga_modal_satuan` | float64 | Harga modal per satuan jual (Rp) | 0.2 | 30350.0 |
| `harga_satuan_ppn` | float64 | Harga modal per satuan jual + PPN 11% (Rp) | 0.2 | 33688.5 |
| `isi_per_box` | float64 | Jumlah satuan jual per satuan pesan | 0.2 | 1.0 |
| `harga_jual` | float64 | Harga jual yang direncanakan (Rp) | 26.4 | 47000.0 |
| `tanggal_pesan` | datetime64[s] | Tanggal pesanan | 0.0 | 2026-06-11 00:00:00 |
| `total_belanja` | float64 | jumlah_pesanan x harga_pesanan (Rp) | 0.2 | 30350.0 |
| `margin_%` | float64 | (harga_jual / harga_satuan_ppn - 1) x 100 | 26.4 | 39.513483829793536 |

## `rekonsiliasi_stok.csv`
1 baris = 1 obat x 1 akhir bulan. Turunan dari stok_bulanan.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `periode` | object | Bulan yang dicek (YYYY-MM) | 0.0 | 2026-05 |
| `periode_berikut` | object | Bulan berikutnya (YYYY-MM) | 0.0 | 2026-06 |
| `nama_key` | object | Kunci nama obat | 0.0 | abocath 20g |
| `nama_obat` | object | Nama obat (penulisan baku) | 0.0 | Abocath 20G (Infus) |
| `satuan` | object | Satuan baku | 1.0 | pcs |
| `harga_jual` | float64 | Harga jual per satuan (Rp) | 0.0 | 12000.0 |
| `stok_awal` | float64 | Stok awal bulan (unit) | 0.0 | 50.0 |
| `restock` | float64 | Barang masuk (unit) | 0.0 | 0.0 |
| `terjual` | float64 | Unit terjual bulan itu | 0.0 | 0.0 |
| `stok_akhir_hitung` | float64 | stok_awal + restock - terjual (unit) | 0.0 | 50.0 |
| `stok_awal_bulan_berikut` | float64 | Stok awal bulan berikutnya yang diisi pemilik (unit) | 0.0 | 50.0 |
| `selisih_unit` | float64 | stok_awal_bulan_berikut - stok_akhir_hitung; negatif = barang keluar tanpa tercatat | 0.0 | 0.0 |
| `selisih_rp` | float64 | selisih_unit x harga_jual (Rp) | 0.0 | 0.0 |
| `flag_beda_satuan` | bool | True jika selisih kemungkinan hanya karena beda satuan (box vs strip), bukan barang hilang | 0.0 | False |

## `riwayat_harga.csv`
1 baris = 1 obat x 1 bulan. Turunan dari penjualan_harian.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `nama_key` | object | Kunci nama obat | 0.0 | abocath 20g |
| `periode` | object | Bulan (YYYY-MM) | 0.0 | 2026-05 |
| `nama_obat` | object | Nama obat (penulisan baku) | 0.0 | Abocath 20G (Infus) |
| `harga_jual` | float64 | Harga jual per satuan bulan itu (Rp) | 0.2 | 12000.0 |

## `produk_ringkasan.csv`
1 baris = 1 obat. Ringkasan seluruh periode + label bentuk sediaan.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `nama_key` | object | Kunci nama obat | 0.0 | ringer laktat |
| `nama_obat` | object | Nama obat (penulisan baku) | 0.0 | Ringer Laktat (RL) (Infus) |
| `satuan` | object | Satuan baku | 3.2 | kolf |
| `harga_jual` | float64 | Harga jual terakhir (Rp) | 1.1 | 17000.0 |
| `stok_terakhir` | float64 | Sisa stok di hari terakhir obat tercatat (unit) | 0.0 | 6.0 |
| `tanggal_terakhir` | datetime64[ns] | Tanggal terakhir obat tercatat di sheet | 0.0 | 2026-11-30 00:00:00 |
| `masih_dijual` | bool | True jika obat masih tercatat per 30 Nov 2026 | 0.0 | True |
| `total_terjual` | float64 | Total unit terjual 24 Mei – 30 Nov 2026 | 0.0 | 93.0 |
| `total_omzet` | float64 | Total omzet rinci (terjual x harga) (Rp) | 0.0 | 1573000.0 |
| `hari_terjual` | int64 | Jumlah hari dengan penjualan | 0.0 | 60 |
| `bentuk_sediaan` | object | Kelompok produk (rule-based dari nama; bukan golongan obat) | 0.0 | Cairan Infus |
| `harga_modal_ppn` | float64 | Harga modal + PPN per satuan dari master harga (Rp) | 44.7 | 11100.000000000002 |
| `nilai_stok_jual` | float64 | stok_terakhir x harga_jual (Rp) | 1.1 | 102000.0 |
| `nilai_stok_modal` | float64 | stok_terakhir x harga_modal_ppn (Rp) | 44.7 | 66600.00000000001 |

## `kpi_bulanan.csv`
1 baris = 1 bulan. Indikator bisnis untuk dasbor.

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `periode` | object | Bulan (YYYY-MM) | 0.0 | 2026-05 |
| `unit_terjual` | float64 | Total unit terjual yang dirinci per obat | 0.0 | 131.0 |
| `omzet_rinci_per_obat` | float64 | Omzet dari rincian per obat (Rp) | 0.0 | 1538000.0 |
| `obat_terjual` | int64 | Jumlah obat berbeda yang terjual | 0.0 | 58 |
| `hari_buka` | int64 | Jumlah hari dengan transaksi | 0.0 | 8 |
| `tambahan` | float64 | Pemasukan tidak dirinci per obat (Rp) | 0.0 | 131000.0 |
| `omzet_kotor` | float64 | Omzet kas (Rp) | 0.0 | 1669000.0 |
| `pengeluaran` | float64 | Pengeluaran operasional (Rp) | 0.0 | 19000.0 |
| `omzet_bersih` | float64 | omzet_kotor - pengeluaran (Rp) | 0.0 | 1650000.0 |
| `persen_tidak_dirinci` | float64 | tambahan / omzet_kotor x 100 | 0.0 | 7.8 |

## `pemetaan_nama_pbf.csv`
1 baris = 1 obat. Sumber: Belanja_Obat.xlsx sheet "Tambahan stok dan jenis".

| Kolom | Tipe | Deskripsi | % kosong | Contoh |
|---|---|---|---|---|
| `nama_key` | object | Kunci nama obat | 0.0 | acetylsisteine 200 mg |
| `nama_obat_apotek` | object | Nama obat di apotek (penulisan baku) | 0.0 | Acetylsisteine 200 mg |
| `nama_pesanan_pbf` | object | Nama obat di katalog PBF (kosong = belum dipetakan) | 42.4 | Acyclovir 200 mg Tab Yar (isi 100) |
| `pbf` | object | Kode PBF | 3.0 | GSM |
| `sisa_stok_saat_order` | float64 | Sisa stok saat daftar pesanan dibuat (unit) | 2.8 | 30.0 |
