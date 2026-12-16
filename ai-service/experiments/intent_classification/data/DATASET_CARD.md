# ApotekSync AI Intent Classification Dataset

## Ringkasan
- Versi: 1.0
- Jumlah sampel: 300
- Kelas intent: 6
- Sampel per kelas: 50
- Bahasa: Indonesia
- Format: CSV dengan kolom `text`, `intent`, `split`, dan `sample_id`.

## Tujuan
Dataset ini disusun untuk eksperimen terkontrol membandingkan pendekatan klasifikasi intent pada AI Service ApotekSync AI. Dataset ini BUKAN riwayat percakapan pelanggan atau data pertanyaan pengguna nyata.

## Sumber dan asal data
Pertanyaan ditulis secara manual berdasarkan enam intent yang sudah didukung AI Service:
`business_summary`, `product_catalog`, `top_selling_products`, `sales_trend`, `stock_movement`, dan `procurement_recommendation`.

Dataset operasional tim Data Science seperti `Gen_Z_Punya.xlsx`, `Belanja_Obat.xlsx`, dan file CSV hasil pemrosesan hanya menjadi konteks domain untuk memahami istilah operasional. Baris data operasional tersebut tidak diubah menjadi pertanyaan pengguna dan bukan sumber langsung sampel teks dalam CSV ini.

## Metode penyusunan
- Seluruh 300 pertanyaan ditulis manual.
- Tidak menggunakan scraping, log chat pelanggan, atau augmentasi/parafrase otomatis.
- Setiap pertanyaan diberi satu label intent utama sesuai definisi fitur AI Service.
- Variasi dibuat pada susunan kata, bentuk pertanyaan, dan istilah operasional.
- Dataset merupakan benchmark prototipe yang dikurasi, bukan representasi distribusi pertanyaan pengguna produksi.

## Definisi label
| Label | Makna |
|---|---|
| `business_summary` | Meminta ringkasan kondisi atau kinerja bisnis apotek. |
| `product_catalog` | Meminta katalog, detail, kategori, atau harga produk. |
| `top_selling_products` | Meminta daftar produk berdasarkan jumlah/volume penjualan tertinggi. |
| `sales_trend` | Meminta tren penjualan atau omzet berdasarkan waktu/periode. |
| `stock_movement` | Meminta klasifikasi atau ringkasan pergerakan persediaan. |
| `procurement_recommendation` | Meminta rekomendasi pengadaan/pemesanan berdasarkan prediksi kebutuhan. |

## Pembagian data dan pencegahan leakage
Setiap kelas memiliki 40 sampel train dan 10 sampel test:
- Train: 240 sampel (40 per kelas).
- Test: 60 sampel (10 per kelas).

Kolom `split` sudah ditetapkan di CSV. Jangan mengacak ulang seluruh dataset sebelum evaluasi. Gunakan hanya `split=train` untuk pelatihan dan cross-validation. Gunakan `split=test` satu kali untuk evaluasi akhir.

Vectorizer dan transformasi yang mempelajari kosakata harus berada di dalam pipeline yang di-fit hanya pada data train. Jangan melakukan fit TF-IDF atau transformasi berbasis seluruh dataset sebelum pemisahan.

Catatan: split ini mencegah baris yang sama muncul pada train dan test, tetapi tidak menjamin independensi linguistik sepenuhnya karena semua pertanyaan ditulis oleh proses penyusunan yang sama. Hasil harus dianggap evaluasi awal. Validasi yang lebih kuat memerlukan pertanyaan baru yang ditulis secara independen atau data penggunaan nyata yang telah dianonimkan dan diizinkan.

## Protokol evaluasi yang disarankan
1. Validasi jumlah kelas, distribusi label, dan duplikasi teks.
2. Pertahankan pembagian train/test yang disediakan.
3. Lakukan tuning hyperparameter dan cross-validation hanya pada train.
4. Fit konfigurasi terpilih pada seluruh train.
5. Evaluasi sekali pada test yang ditahan.
6. Laporkan Accuracy, Macro Precision, Macro Recall, Macro F1, confusion matrix, dan latency.
7. Jangan gunakan hasil test untuk tuning berulang atau memilih hyperparameter.

## Batasan
- Dataset berukuran kecil (300 sampel).
- Pertanyaan ditulis manual, bukan dikumpulkan dari pengguna nyata.
- Hanya mencakup enam intent yang didukung.
- Belum mencakup intent unsupported, ambiguous, atau multi-intent.
- Tidak mengukur kualitas jawaban, factuality, kualitas generasi Gemini, atau kinerja end-to-end.
- Hasil belum tentu mewakili variasi bahasa pengguna apotek sebenarnya.

## Reproduksibilitas
- `sample_id` dan `split` disimpan pada setiap baris.
- Jangan mengubah pembagian split saat mereproduksi eksperimen.
- Catat versi library, random seed, hyperparameter, dan perangkat keras ketika melaporkan hasil.

## Penggunaan yang bertanggung jawab
Jangan menyebut dataset ini sebagai data pelanggan nyata, survei representatif, atau bukti akurasi produksi. Dataset ini adalah data eksperimen internal yang disusun manual.
