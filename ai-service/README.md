# ApotekSync AI — AI Service

Layanan percakapan berbasis AI untuk analitik operasional apotek, wawasan penjualan, pergerakan persediaan, dan rekomendasi pengadaan.

## Menjalankan Seluruh Aplikasi Secara Lokal

Untuk menjalankan seluruh aplikasi secara lokal, buka empat terminal PowerShell pada direktori root repository `apotek-sync-ai`. Jalankan setiap layanan pada terminal masing-masing sesuai urutan berikut.

### 1. Terminal 1 — Data Science API

```powershell
cd .\data-science
.\.venv\Scripts\Activate.ps1
python -m uvicorn api.main:app --reload --port 8001
```

### 2. Terminal 2 — AI Service

```powershell
cd .\ai-service
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Terminal 3 — Express Backend

```powershell
cd .\backend
npm run dev
```

### 4. Terminal 4 — Frontend

```powershell
cd .\frontend
npm run dev
```

### Alamat Layanan Lokal

| Layanan | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Express Backend | http://localhost:4000 |
| AI Service | http://localhost:8000 |
| Data Science API | http://localhost:8001 |

**Catatan:**
- Pastikan dependensi setiap layanan sudah terinstal.
- Pastikan virtual environment Data Science dan AI Service sudah tersedia.
- Pastikan konfigurasi environment variables sudah disiapkan.
- Jalankan Data Science API terlebih dahulu agar AI Service dapat mengambil data analitik.
- Jalankan seluruh layanan sebelum menguji aplikasi melalui frontend.

---

**Program:** Dicoding Asah 2026 Capstone  
**Project Partner:** Apotek Gen Z  
**Service:** AI Service  
**Primary Language:** Python  
**API Framework:** FastAPI  
**Classifier Intent:** TF-IDF + Calibrated Linear SVM

# 1. Gambaran Umum

AI Service merupakan layanan mandiri dalam ekosistem ApotekSync AI. Layanan ini memungkinkan pengguna meminta informasi operasional apotek melalui pertanyaan berbahasa alami dalam Bahasa Indonesia.

Layanan ini mengklasifikasikan pertanyaan yang masuk, mengambil hasil analitik yang relevan dari Data Science API, lalu menyusun informasi yang diterima menjadi respons terstruktur.

Express Backend berperan sebagai gerbang aplikasi dan menangani autentikasi pengguna sebelum meneruskan permintaan ke AI Service.

Selain fungsi operasionalnya, AI Service memiliki eksperimen klasifikasi intent yang mengevaluasi Keyword Baseline berbasis aturan terhadap tiga pendekatan machine learning.

Classifier machine learning terpilih, yaitu TF-IDF + Calibrated Linear SVM, telah diintegrasikan ke dalam aplikasi dan diuji melalui AI Service serta Express Backend.

## Tanggung Jawab Utama

- Mengklasifikasikan pertanyaan berbahasa alami ke dalam intent analitik apotek yang didukung.
- Mengambil data analitik yang telah diproses melalui Data Science API.
- Menyusun hasil analitik menjadi respons yang mudah dibaca.
- Menangani pertanyaan yang tidak didukung dan pertanyaan ambigu.
- Menangani kesalahan pada layanan upstream dan pemrosesan data.
- Menyediakan endpoint REST API melalui FastAPI.
- Terintegrasi dengan Express Backend.
- Menjaga agar eksperimen klasifikasi intent dapat direproduksi.
- Mengevaluasi performa classifier, confidence, latensi, dan ukuran model.

# 2. Pernyataan Masalah

Informasi operasional apotek tersebar pada catatan penjualan, produk, persediaan, dan pengadaan.

Pengguna mungkin perlu membuka beberapa laporan atau memahami hasil analitik untuk menjawab pertanyaan operasional sehari-hari.

AI Service menyediakan antarmuka percakapan yang mengarahkan pertanyaan pengguna ke endpoint analitik yang sesuai dan menyajikan informasi yang diterima dalam format yang lebih mudah dipahami.

# 3. Tujuan

1. Menyediakan antarmuka bahasa alami untuk analitik operasional apotek.
2. Mengidentifikasi intent di balik pertanyaan pengguna.
3. Mengambil hasil analitik yang sesuai dari Data Science API.
4. Menyajikan hasil analitik dalam respons terstruktur.
5. Menangani permintaan yang tidak didukung dan permintaan ambigu.
6. Terintegrasi dengan Express Backend melalui REST API.
7. Membandingkan classifier intent berbasis aturan dan machine learning.
8. Mengevaluasi performa klasifikasi menggunakan metrik yang konsisten.
9. Menerapkan penanganan ambiguitas berbasis confidence untuk mengurangi kesalahan pengalihan intent.

# 4. Arsitektur Sistem

## 4.1 Komponen Sistem

| Komponen | Tanggung Jawab |
|---|---|
| Frontend | Menerima pertanyaan pengguna dan menampilkan respons. |
| Express Backend | Melakukan autentikasi pengguna dan meneruskan permintaan chat ke AI Service. |
| AI Service | Mengklasifikasikan intent, mengambil data analitik, dan menyusun respons. |
| Data Science API | Menyediakan data yang telah diproses, analitik, dan keluaran prediktif. |
| PostgreSQL | Menyimpan data aplikasi yang dikelola melalui backend. |
| Gemini API | Menyediakan fungsionalitas integrasi generative AI. |

## 4.2 Alamat Layanan Lokal

| Layanan | Alamat Lokal | Port |
|---|---|---:|
| Frontend | `http://localhost:5173` | 5173 |
| Express Backend | `http://localhost:4000` | 4000 |
| AI Service | `http://localhost:8000` | 8000 |
| Data Science API | `http://localhost:8001` | 8001 |
| PostgreSQL | `localhost:5432` | 5432 |

## 4.3 Alur Permintaan

```text
Pengguna
  |
  v
Frontend
  |
  v
Express Backend
  |
  |-- Autentikasi pengguna
  |-- POST /api/v1/ai/chat
  |
  v
AI Service (FastAPI)
  |
  |-- Classifier Intent
  |     |
  |     |-- Pemeriksaan Pertanyaan di Luar Cakupan
  |     |
  |     |-- TF-IDF + Calibrated Linear SVM
  |     |
  |     |-- Ambang Batas Confidence
  |
  |-- Layanan Chat
        |
        |-- Klien Data Science
        |       |
        |       v
        |   Data Science API
        |       |
        |       v
        |   Hasil Analitik Terproses
        |
        |-- Pemformat Respons
  |
  v
Respons Terstruktur
  |
  v
Express Backend
  |
  v
Frontend
```

AI Service tidak mengakses PostgreSQL secara langsung maupun membaca berkas Excel sumber. Informasi analitik diperoleh melalui Data Science API.

## 4.4 Tanggung Jawab Setiap Layanan

Sistem membagi tanggung jawab operasional sebagai berikut:

- Data Science menangani persiapan data, model analitik, dan keluaran DS API.
- AI Service menangani klasifikasi intent, pengaturan alur permintaan, dan penyusunan respons.
- Express Backend menangani autentikasi aplikasi dan berperan sebagai gerbang layanan.
- Frontend menyediakan antarmuka interaksi pengguna.

AI Service tidak mengakses basis data aplikasi secara langsung.

# 5. Fitur AI yang Didukung

Aplikasi mendukung enam intent operasional.

| Intent | Tujuan | Contoh Pertanyaan |
|---|---|---|
| `business_summary` | Ringkasan performa bisnis dan temuan utama. | Bagaimana kondisi bisnis apotek? |
| `product_catalog` | Katalog dan informasi produk. | Berapa harga obat yang tersedia? |
| `top_selling_products` | Produk dengan penjualan tertinggi. | Produk terlaris di apotek apa saja? |
| `sales_trend` | Tren penjualan historis. | Bagaimana tren penjualan apotek? |
| `stock_movement` | Klasifikasi pergerakan stok produk. | Bagaimana pergerakan stok obat? |
| `procurement_recommendation` | Rekomendasi pengadaan berdasarkan hasil peramalan permintaan. | Obat apa yang perlu segera dipesan? |

Layanan ini juga mendukung:

- Penanganan pertanyaan yang tidak didukung.
- Deteksi pertanyaan ambigu.
- Klasifikasi berbasis confidence.
- Penanganan kesalahan API upstream.
- Penanganan respons tidak valid.
- Penanganan kesalahan pemformatan respons.

Diagnosis medis, rekomendasi pengobatan, dan saran dosis obat berada di luar cakupan analitik operasional yang didukung.

# 6. Klasifikasi Intent

## 6.1 Pendekatan Klasifikasi

Klasifikasi intent mengidentifikasi kategori operasional dari pertanyaan pengguna yang disampaikan dalam bahasa alami.

Proyek ini pada awalnya menggunakan Keyword Baseline berbasis aturan, kemudian mengevaluasi tiga pendekatan machine learning.

Model yang dipilih adalah TF-IDF + Calibrated Linear SVM.

### Konfigurasi Classifier pada Aplikasi

| Properti | Konfigurasi |
|---|---|
| Classifier aktif | `svm` |
| Model | TF-IDF + Calibrated Linear SVM |
| Berkas model | `model_2_tfidf_svm_calibrated.joblib` |
| Metode confidence | `predict_proba()` |
| Ambang batas confidence | 0.60 |
| Perilaku saat confidence rendah | Mengembalikan `ambiguous` |
| Implementasi baseline | Pencocokan kata kunci |

Konfigurasi classifier diatur melalui variabel lingkungan:

```env
INTENT_CLASSIFIER=svm
INTENT_SVM_CONFIDENCE_THRESHOLD=0.60
```

Keyword Baseline tetap tersedia dalam implementasi classifier untuk keperluan perbandingan dan eksperimen.

## 6.2 Alur Klasifikasi

Proses klasifikasi pada aplikasi terdiri dari tahapan berikut:

1. Menerima pertanyaan dalam bahasa alami.
2. Melakukan normalisasi teks pertanyaan.
3. Memeriksa apakah pertanyaan mengandung kata kunci terkait medis yang tidak didukung.
4. Memuat dan menjalankan classifier intent yang dipilih.
5. Memperoleh intent hasil prediksi dan nilai confidence.
6. Membandingkan nilai confidence dengan threshold yang telah dikonfigurasi.
7. Mengembalikan intent hasil prediksi atau hasil ambigu.
8. Meneruskan hasil klasifikasi yang diterima ke Layanan Chat.
9. Mengambil hasil analitik yang sesuai dari Data Science API.
10. Menyusun hasil menjadi respons terstruktur.

## 6.3 Ambang Batas Confidence

SVM terkalibrasi menyediakan probabilitas kelas melalui `predict_proba()`.

Aplikasi menggunakan ambang batas confidence sebesar 0,60.

```python
if confidence < SVM_CONFIDENCE_THRESHOLD:
    return {
        "intent": "ambiguous",
        "confidence": round(confidence, 4),
        "parameters": {},
    }
```

Perilakunya adalah sebagai berikut:

| Confidence | Perilaku Aplikasi |
|---|---|
| Di bawah 0,60 | Mengembalikan `ambiguous`. |
| Sama dengan atau di atas 0,60 | Menerima intent hasil prediksi. |

Ambang batas confidence digunakan sebagai mekanisme penanganan ambiguitas. Nilai ini tidak boleh dianggap sebagai jaminan bahwa setiap prediksi yang diterima pasti benar.

## 6.4 Penanganan Pertanyaan di Luar Cakupan

Classifier memeriksa kata kunci yang tidak didukung sebelum menjalankan classifier yang dipilih.

Contohnya meliputi:

- Dosis obat.
- Aturan minum.
- Diagnosis penyakit.
- Rekomendasi terapi.
- Resep obat.

Pertanyaan yang terdeteksi oleh mekanisme ini akan diklasifikasikan sebagai `unsupported`, bukan dipaksakan masuk ke salah satu dari enam intent operasional yang didukung.

Mekanisme ini berbasis aturan dan bukan sistem deteksi out-of-domain yang menyeluruh.

# 7. Sumber Data dan Prapemrosesan

## 7.1 Data Analitik Operasional

AI Service menggunakan keluaran yang telah diproses oleh Data Science API.

Berkas sumber asli dikelola oleh tim Data Science.

| Berkas Sumber | Deskripsi |
|---|---|
| `Gen_Z_Punya.xlsx` | Sumber operasional yang berisi informasi penjualan, persediaan, rekap kas, dan harga produk. |
| `Belanja_Obat.xlsx` | Sumber pengadaan yang berisi catatan pembelian serta pemetaan pemasok dan produk. |

Berkas tersebut tidak dimuat secara langsung oleh AI Service.

Pipeline Data Science menyiapkan data sumber dan menyediakan hasil analitik melalui API.

Dokumentasi Data Science terkait:

- `README.md`
- `DATA_DICTIONARY.md`
- `DATA_CONTRACT.md`
- `CHECKLIST_DS.md`

## 7.2 Prapemrosesan Data Science

Prapemrosesan menjadi tanggung jawab pipeline Data Science.

Tahapan yang didokumentasikan meliputi:

1. Memuat data dari berkas sumber Excel.
2. Membersihkan data dan mengonversi tipe data.
3. Menstandarkan nama produk.
4. Menstandarkan satuan.
5. Menangani nilai yang hilang.
6. Mengagregasikan catatan duplikat.
7. Melakukan rekayasa fitur.
8. Memvalidasi data.
9. Mengembangkan model dan mengekspor hasil analitik melalui API.

AI Service menggunakan hasil yang telah diproses melalui `app/services/ds_client.py`.

AI Service tidak mengulangi proses prapemrosesan data sumber.

## 7.3 Dataset Klasifikasi Intent

Dataset terpisah disiapkan untuk eksperimen klasifikasi intent.

| Properti | Deskripsi |
|---|---|
| Dataset | `intent_dataset.csv` |
| Penyusunan | Penulisan pertanyaan dan pelabelan intent secara manual |
| Jumlah sampel | 300 |
| Kelas intent | 6 |
| Sampel data latih | 240 |
| Sampel data uji | 60 |
| Data latih per kelas | 40 |
| Data uji per kelas | 10 |

Enam label yang digunakan adalah:

- `business_summary`
- `product_catalog`
- `top_selling_products`
- `sales_trend`
- `stock_movement`
- `procurement_recommendation`

Dataset ini merupakan tolok ukur eksperimen yang disusun secara manual, bukan kumpulan percakapan pelanggan sebenarnya.

Dokumentasi dataset secara terperinci tersedia di:

`experiments/intent_classification/data/DATASET_CARD.md`

## 7.4 Pencegahan Data Leakage

Eksperimen menggunakan kolom `split` yang telah ditentukan pada dataset.

| Pembagian | Sampel | Penggunaan |
|---|---:|---|
| Train | 240 | Pelatihan model, cross-validation, dan pemilihan hyperparameter. |
| Data uji | 60 | Evaluasi pada data yang tidak digunakan saat pelatihan. |
| Total | 300 | Keseluruhan dataset. |

Protokol evaluasi mencakup:

- Mempertahankan pembagian data latih dan data uji yang telah ditentukan.
- Melakukan fitting TF-IDF di dalam pipeline pelatihan.
- Melakukan cross-validation hanya pada data latih.
- Tidak menggunakan data uji untuk penyetelan hyperparameter.
- Memeriksa pertanyaan hasil normalisasi yang duplikat.
- Memeriksa tumpang tindih teks antara data latih dan data uji.
- Menggunakan sampel uji yang sama untuk seluruh pendekatan kandidat.

Karena dataset disusun secara manual, hasilnya perlu dipahami sebagai tolok ukur awal dalam kondisi terkontrol. Pertanyaan independen masih diperlukan untuk validasi eksternal.

# 8. Integrasi Data Science API

Base URL Data Science API dikonfigurasi melalui:

```env
DS_API_BASE_URL=http://127.0.0.1:8001/api/v1/ds
```

## 8.1 Endpoint yang Digunakan

| Endpoint | Metode | Tujuan |
|---|---|---|
| `/health` | GET | Memeriksa ketersediaan DS API. |
| `/meta` | GET | Mengambil metadata dataset. |
| `/business-summary` | GET | Mengambil ringkasan performa bisnis. |
| `/product-catalog` | GET | Mengambil katalog produk. |
| `/product-catalog/{id}` | GET | Mengambil detail produk. |
| `/top-selling-products` | GET | Mengambil daftar produk terlaris. |
| `/sales-trend` | GET | Mengambil tren penjualan. |
| `/stock-movement` | GET | Mengambil analisis pergerakan stok. |
| `/procurement-recommendation` | GET | Mengambil rekomendasi pengadaan. |

Layanan Chat memilih metode DS Client yang sesuai berdasarkan intent yang terdeteksi.

Data yang diterima divalidasi sebelum diteruskan ke Pemformat Respons.

# 9. Analitik Prediktif dari Data Science

Model prediktif operasional dikembangkan dan dikelola oleh tim Data Science.

AI Service menggunakan hasil model tersebut dan tidak melatih model operasional ini.

| Tugas | Model / Konfigurasi | Metrik yang Dilaporkan |
|---|---|---|
| Peramalan permintaan | Moving Average, 12 weeks | WAPE sekitar 78,11% |
| Klasifikasi penjualan produk | Logistic Regression | F1-score approximately 0.653 |
| Pengelompokan pergerakan persediaan | KMeans, k=4 | Silhouette Score dan Inertia didokumentasikan oleh tim Data Science |

Keluaran rekomendasi pengadaan menggunakan horizon peramalan empat minggu pada implementasi saat ini.

Karena nilai WAPE yang dilaporkan relatif tinggi, rekomendasi pengadaan sebaiknya digunakan sebagai bahan pendukung keputusan dan tetap diverifikasi oleh petugas apotek.

# 10. Eksperimen Klasifikasi Intent

## 10.1 Tujuan Eksperimen

Eksperimen membandingkan Keyword Baseline berbasis aturan dengan tiga pendekatan machine learning untuk mengklasifikasikan pertanyaan operasional apotek dalam Bahasa Indonesia.

Tujuannya adalah mengevaluasi performa klasifikasi, latensi komputasi, dan ukuran model menggunakan dataset pengujian yang sama.

## 10.2 Pendekatan yang Dibandingkan

Empat pendekatan digunakan dalam eksperimen ini.

| Pendekatan | Representasi Teks | Classifier |
|---|---|---|
| Keyword Baseline | Kata kunci dan frasa yang telah ditentukan | Pencocokan berbasis aturan |
| Model 1 | TF-IDF | Logistic Regression |
| Model 2 | TF-IDF | Calibrated Linear SVM |
| Model 3 | Embedding Sentence Transformer multibahasa | Logistic Regression |

### Keyword Baseline

Baseline menggunakan kata kunci dan frasa yang telah ditentukan untuk enam intent yang didukung.

Sistem mengidentifikasi frasa yang cocok dan memilih intent dengan jumlah kata kunci yang sesuai paling banyak.

Nilai confidence pada pendekatan ini bersifat heuristik dan bukan probabilitas statistik yang telah dikalibrasi.

### TF-IDF + Logistic Regression

Model menggunakan TF-IDF untuk merepresentasikan fitur teks dan Logistic Regression untuk klasifikasi.

### TF-IDF + Calibrated Linear SVM

Model menggunakan fitur TF-IDF dan Linear SVM dengan kalibrasi probabilitas.

Classifier yang telah dikalibrasi menyediakan `predict_proba()` untuk penanganan aplikasi berbasis confidence.

### Multilingual Sentence Transformer + Logistic Regression

Model menggunakan Sentence Transformer multibahasa pra-latih untuk menghasilkan embedding teks.

Classifier Logistic Regression dilatih menggunakan embedding yang dihasilkan.

Encoder pra-latih tidak menjalani fine-tuning menggunakan dataset eksperimen.

## 10.3 Metrik Evaluasi

Eksperimen menggunakan metrik berikut:

- Accuracy
- Macro Precision
- Macro Recall
- Macro F1
- Confusion Matrix
- Rata-rata latensi prediksi per pertanyaan
- Ukuran berkas model tersimpan

Metrik rata-rata makro memberikan bobot yang sama kepada setiap kelas intent.

Latensi diukur sebagai rata-rata waktu prediksi per pertanyaan setelah proses warm-up.

Ukuran model mengacu pada artefak model yang disimpan. Keyword Baseline tidak memiliki artefak model serialisasi tersendiri sehingga ukuran modelnya tidak berlaku.

## 10.4 Pelatihan dan Pemilihan Model

Tiga kandidat machine learning dilatih menggunakan 240 sampel data latih.

Eksperimen menggunakan Stratified 5-Fold Cross-Validation pada data latih.

Pemilihan model didasarkan pada CV Macro F1 yang dihitung hanya dari data latih, dengan latensi sebagai kriteria pemecah nilai yang sama.

Test set tetap yang berisi 60 sampel digunakan untuk evaluasi komparatif pada data uji yang tidak digunakan selama pelatihan.

## 10.5 Hasil Evaluasi Perbandingan Model

Evaluasi membandingkan Keyword Baseline dengan tiga pendekatan machine learning menggunakan 60 data pengujian yang sama.

| Model | Akurasi | Macro Precision | Macro Recall | Macro F1 |
|---|---:|---:|---:|---:|
| Keyword Baseline | 33,33% | 80,95% | 28,57% | 41,60% |
| TF-IDF + Logistic Regression | 93,33% | 93,64% | 93,33% | 93,32% |
| TF-IDF + Calibrated Linear SVM | **95,00%** | **95,12%** | **95,00%** | **94,90%** |
| Multilingual Sentence Transformer + Logistic Regression | 93,33% | 94,19% | 93,33% | 93,29% |

### Hasil Cross-Validation dan Efisiensi Model

Hasil berikut berasal dari metadata eksperimen utama.

| Model | CV Macro F1 | Latensi (ms/pertanyaan) | Ukuran Model (MB) |
|---|---:|---:|---:|
| TF-IDF + Logistic Regression | 93,81% | 1,161 | 0,021 |
| TF-IDF + Calibrated Linear SVM | **94,20%** | 3,606 | 0,083 |
| Multilingual Sentence Transformer + Logistic Regression | 93,63% | 13,057 | 465,142 |

Keyword Baseline merupakan implementasi berbasis aturan dan tidak memiliki artefak model tersimpan secara terpisah.

**Catatan pengukuran:** evaluasi komparatif tambahan mencatat latensi yang berbeda, yaitu 0,518 ms/pertanyaan untuk Logistic Regression, 3,346 ms/pertanyaan untuk Calibrated SVM, dan 9,913 ms/pertanyaan untuk Sentence Transformer. Angka tersebut berasal dari pengukuran pada eksperimen tambahan dan tidak dicampurkan dengan hasil latensi eksperimen utama.

Berdasarkan hasil eksperimen utama, TF-IDF + Calibrated Linear SVM dipilih karena memperoleh CV Macro F1 tertinggi sebesar 94,20% dan Macro F1 pengujian sebesar 94,90%.

## 10.6 Analisis Confusion Matrix

Confusion matrix menunjukkan jumlah prediksi benar dan salah untuk setiap intent.

### Keyword Baseline

Baseline mengalami kesulitan mengenali variasi susunan kata dalam pertanyaan.

Kelas dengan recall terendah adalah:

- `product_catalog`: 20% recall.
- `sales_trend`: 20% recall.

Hal ini menunjukkan bahwa pencocokan kata kunci yang telah ditentukan belum cukup mencakup seluruh variasi bahasa dalam tolok ukur.

### TF-IDF + Logistic Regression

Model mengklasifikasikan sebagian besar sampel pengujian dengan benar.

Kesalahan yang masih ditemukan meliputi:

- Pertanyaan pengadaan yang diklasifikasikan sebagai pergerakan stok.
- Pertanyaan katalog produk yang diklasifikasikan sebagai pergerakan stok.
- Pertanyaan pergerakan stok yang diklasifikasikan sebagai tren penjualan atau produk terlaris.

### TF-IDF + Calibrated Linear SVM

SVM mengklasifikasikan dengan benar:

- Seluruh sampel ringkasan bisnis.
- Seluruh sampel katalog produk.
- Seluruh sampel tren penjualan.
- Seluruh sampel produk terlaris.

Kesalahan yang masih terjadi terdapat pada:

- Rekomendasi pengadaan.
- Pergerakan stok.

### Multilingual Sentence Transformer + Logistic Regression

Model menunjukkan performa yang baik pada intent ringkasan bisnis, pengadaan, dan katalog produk.

Namun, beberapa kesalahan masih terjadi pada intent tren penjualan, pergerakan stok, dan produk terlaris.

### Analisis Kesalahan

Ditemukan tiga kesalahan klasifikasi pada SVM:

| Intent Aktual | Intent Prediksi | Pertanyaan |
|---|---|---|
| `stock_movement` | `top_selling_products` | Tunjukkan produk yang jarang mengalami penjualan. |
| `stock_movement` | `sales_trend` | Bagaimana pembagian produk menurut kecepatan penjualan? |
| `procurement_recommendation` | `stock_movement` | Obat mana yang berpotensi kehabisan persediaan? |

Kesalahan tersebut menunjukkan adanya kemiripan makna antara pertanyaan mengenai pergerakan persediaan, performa penjualan, dan pengadaan.

Model dapat keliru membedakan pertanyaan ketika susunan katanya memuat konsep yang saling berkaitan di beberapa kategori operasional.

## 10.7 Evaluasi Ambang Batas Confidence

Evaluasi tambahan dilakukan untuk mengamati perilaku mekanisme ambang batas confidence sebesar 0,60 pada model TF-IDF + Calibrated Linear SVM.

Pengujian menggunakan 60 sampel dari test set yang telah ditentukan sebelumnya.

### Hasil

| Parameter | Hasil |
|---|---:|
| Jumlah sampel pengujian | 60 |
| Ambang batas confidence | 0,60 |
| Prediksi diterima | 50 |
| Prediksi ambigu | 10 |
| Prediksi diterima yang benar | 50 |
| Prediksi diterima yang salah | 0 |
| Coverage | 83,33% |
| Akurasi pada prediksi diterima | 100,00% |

Coverage dihitung dengan membandingkan jumlah prediksi yang diterima terhadap seluruh sampel pengujian.

Akurasi prediksi diterima dihitung berdasarkan jumlah prediksi benar di antara prediksi yang melewati threshold.

Hasil tersebut menunjukkan bahwa mekanisme threshold menolak prediksi dengan confidence di bawah 0,60 dan mengembalikannya sebagai `ambiguous`.

Nilai akurasi 100% hanya berlaku pada 50 prediksi yang diterima dalam dataset pengujian ini. Nilai tersebut bukan jaminan bahwa sistem akan selalu menghasilkan prediksi benar pada pertanyaan pengguna sebenarnya.

Hasil evaluasi threshold merupakan analisis tambahan pada test set yang sama, bukan pengujian independen menggunakan dataset baru.

### Dokumentasi dan Reproduksibilitas

Hasil evaluasi threshold harus didukung oleh artefak pengujian yang memuat:

- Pertanyaan pengujian.
- Label aktual.
- Prediksi model sebelum penerapan threshold.
- Nilai confidence.
- Status diterima atau ambigu.
- Hasil prediksi setelah penerapan threshold.

Artefak tersebut digunakan untuk menelusuri kembali perhitungan coverage dan akurasi prediksi yang diterima.

Jangan mengklaim evaluasi threshold dapat direproduksi hanya dari angka ringkasan. Pastikan file hasil pengujiannya memang tersimpan.

## 10.8 Keterbatasan Eksperimen

Eksperimen ini memiliki beberapa keterbatasan:

1. Dataset berisi pertanyaan yang disusun secara manual, bukan percakapan pelanggan nyata yang dikumpulkan secara independen.
2. Tolok ukur hanya mencakup enam kelas intent yang didukung.
3. Test set terdiri atas 60 sampel, dengan 10 sampel untuk setiap kelas.
4. Satu kesalahan klasifikasi mengubah nilai recall suatu kelas sebesar 10 poin persentase.
5. SVM terkalibrasi masih dapat keliru membedakan pertanyaan yang memiliki kemiripan makna.
6. Nilai confidence tidak menjamin bahwa suatu prediksi benar.
7. Pemeriksaan kata kunci untuk pertanyaan di luar cakupan bukan mekanisme deteksi out-of-domain yang menyeluruh.
8. Test set tetap yang sama digunakan pada evaluasi model awal serta analisis komparatif dan threshold berikutnya.
9. Validasi eksternal menggunakan pertanyaan yang dikumpulkan secara independen masih diperlukan.

Oleh karena itu, hasil komparasi dan threshold perlu dipahami sebagai temuan pada tolok ukur terkontrol, bukan sebagai bukti bahwa model dapat melakukan generalisasi terhadap seluruh pertanyaan pengguna apotek.

# 11. Artefak Eksperimen

Berkas eksperimen disimpan pada struktur berikut:

```text
experiments/
└── intent_classification/
    ├── data/
    │   ├── DATASET_CARD.md
    │   ├── intent_dataset.csv
    │   └── split_summary.csv
    │
    ├── artifacts/
    │   ├── comparative_evaluation/
    │   │   ├── comparison_results.csv
    │   │   ├── evaluation_metadata.json
    │   │   ├── test_predictions.csv
    │   │   ├── keyword_baseline_confusion_matrix.csv
    │   │   ├── keyword_baseline_classification_report.json
    │   │   ├── tf_idf_logistic_regression_confusion_matrix.csv
    │   │   ├── tf_idf_logistic_regression_classification_report.json
    │   │   ├── tf_idf_calibrated_linear_svm_confusion_matrix.csv
    │   │   ├── tf_idf_calibrated_linear_svm_classification_report.json
    │   │   ├── multilingual_sentence_transformer_logistic_regression_confusion_matrix.csv
    │   │   └── multilingual_sentence_transformer_logistic_regression_classification_report.json
    │   │
    │   ├── model_1_tfidf_logreg.joblib
    │   ├── model_2_tfidf_svm_calibrated.joblib
    │   ├── model_3_sentence_transformer_encoder/
    │   ├── model_3_sentence_transformer_logreg.joblib
    │   ├── comparison_results.csv
    │   ├── model_metadata.json
    │   ├── selected_model_classification_report.json
    │   └── selected_model_confusion_matrix.csv
    │
    ├── evaluate_keyword_vs_ml.py
    └── train_compare_models.py
```

### Berkas Utama Eksperimen

| File | Tujuan |
|---|---|
| `intent_dataset.csv` | Dataset intent yang disusun secara manual. |
| `DATASET_CARD.md` | Menjelaskan proses penyusunan dataset dan keterbatasannya. |
| `train_compare_models.py` | Melatih dan membandingkan tiga kandidat model ML. |
| `evaluate_keyword_vs_ml.py` | Mengevaluasi Keyword Baseline dan artefak ML yang telah dilatih sebelumnya tanpa pelatihan ulang. |
| `comparison_results.csv` | Menyimpan hasil perbandingan awal model machine learning. |
| `model_metadata.json` | Menyimpan metadata pelatihan dan pemilihan model. |
| `evaluation_metadata.json` | Menyimpan protokol evaluasi komparatif dan sidik jari dataset. |
| `test_predictions.csv` | Menyimpan label aktual dan hasil prediksi dari keempat pendekatan. |
| `*_confusion_matrix.csv` | Confusion matrix for each approach. |
| `*_classification_report.json` | Metrik klasifikasi untuk setiap kelas. |

Skrip evaluasi komparatif memuat artefak model yang telah disimpan. Skrip ini tidak melatih ulang atau melakukan tuning model.

# 12. Integrasi Gemini

Proyek ini memiliki modul integrasi Gemini:

`app/services/gemini_service.py`

Modul tersebut menggunakan Google Gen AI SDK.

Modul ini menjadi dasar untuk fungsionalitas generative AI.

Saat ini, enam intent operasional terutama mengandalkan:

- Intent classification.
- Pengambilan data melalui Data Science API.
- Deterministic response formatting.

Keberadaan modul Gemini tidak berarti seluruh respons operasional dihasilkan oleh Gemini.

Berkas pengujian Gemini adalah:

`tests/test_gemini.py`

Jalankan pengujian hanya setelah mengonfigurasi API key yang valid dan memeriksa perilaku pengujian yang diharapkan.

# 13. Dokumentasi API

AI Service menyediakan endpoint FastAPI.

## 13.1 Pemeriksaan Status Layanan

```http
GET /health
```

Contoh respons:

```json
{
  "status": "ok"
}
```

## 13.2 Endpoint Chat

```http
POST /chat
Content-Type: application/json
```

Contoh permintaan:

```json
{
  "question": "Bagaimana kondisi bisnis apotek?",
  "locale": "id-ID"
}
```

Contoh respons:

```json
{
  "status": "success",
  "intent": "business_summary",
  "confidence": 0.9411,
  "answer": "Ringkasan kondisi bisnis apotek...",
  "data": {
    "analysis_type": "business_summary"
  },
  "error_code": null
}
```

Nilai confidence pada contoh hanya bersifat ilustratif. Nilai sebenarnya bergantung pada pertanyaan dan keluaran model.

Objek `data` berisi keluaran analitik terstruktur. Field yang tersedia dapat berbeda sesuai intent.

## 13.3 Status Respons

| Status | Keterangan |
|---|---|
| `success` | Permintaan berhasil diproses. |
| `unsupported` | Pertanyaan berada di luar cakupan yang didukung. |
| `clarification` | Informasi tambahan diperlukan. |
| `error` | Terjadi kesalahan selama pemrosesan. |
| `not_implemented` | Fungsionalitas yang diminta belum diimplementasikan. |

## 13.4 Endpoint Integrasi Express

Frontend menggunakan endpoint Express Backend yang telah diautentikasi:

```http
POST /api/v1/ai/chat
```

Express melakukan autentikasi pengguna dan meneruskan pertanyaan ke AI Service.

Endpoint Express dan endpoint langsung AI Service `/chat` merupakan dua titik masuk API yang berbeda.

# 14. Penanganan Kesalahan

Layanan Chat menangani kegagalan layanan upstream dan kesalahan pemformatan respons.

| Kode Kesalahan | Keterangan |
|---|---|
| `DS_API_ERROR` | Data Science API tidak dapat diakses atau mengembalikan respons yang menunjukkan kegagalan. |
| `INVALID_DS_RESPONSE` | Data Science API mengembalikan struktur respons yang tidak valid. |
| `FORMATTER_ERROR` | Data yang diterima tidak dapat disusun ke dalam format respons yang diharapkan. |
| `INTENT_CLASSIFIER_ERROR` | Proses klasifikasi intent gagal karena terjadi kesalahan pada classifier. |

Layanan mengembalikan kesalahan terstruktur dan pesan yang mudah dipahami pengguna, bukan menampilkan stack trace internal melalui respons API.

Exception internal dapat dicatat dalam log untuk keperluan debugging.

# 15. Keamanan dan Konfigurasi

- Simpan berkas `.env` hanya di lingkungan lokal.
- Jangan pernah melakukan commit terhadap API key, kata sandi, access token, atau rahasia layanan.
- Gunakan `.env.example` untuk mendokumentasikan nama variabel tanpa menyertakan kredensial asli.
- Autentikasi pengguna ditangani oleh Express Backend.
- Express mengirimkan header `X-Service-Token` ke AI Service.
- Validasi token layanan pada sisi AI Service harus diimplementasikan dan diverifikasi sebelum komunikasi antarlayanan dianggap aman untuk produksi.
- Jangan mengekspos AI Service secara langsung ke jaringan publik yang tidak tepercaya tanpa autentikasi dan kontrol jaringan yang sesuai.
- Jangan mencatat data operasional atau data sensitif apotek ke dalam log jika tidak diperlukan.

# 16. Struktur Proyek

```text
ai-service/
│
├── app/
│   ├── __init__.py
│   ├── main.py
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── chat.py
│   │
│   └── services/
│       ├── chat_service.py
│       ├── ds_client.py
│       ├── gemini_service.py
│       ├── intent_classifier.py
│       └── response_formatter.py
│
├── experiments/
│   └── intent_classification/
│       ├── data/
│       │   ├── DATASET_CARD.md
│       │   ├── intent_dataset.csv
│       │   └── split_summary.csv
│       │
│       ├── artifacts/
│       │   ├── comparative_evaluation/
│       │   ├── model_1_tfidf_logreg.joblib
│       │   ├── model_2_tfidf_svm_calibrated.joblib
│       │   ├── model_3_sentence_transformer_encoder/
│       │   ├── model_3_sentence_transformer_logreg.joblib
│       │   ├── comparison_results.csv
│       │   └── model_metadata.json
│       │
│       ├── evaluate_keyword_vs_ml.py
│       └── train_compare_models.py
│
├── tests/
│   └── (pengujian tambahan)
│
├── .env
├── .env.example
├── .gitignore
├── ai_service_test_report.csv
├── debug_intent.py
├── test_ai_service.py
├── test_intent_classifier.py
├── test_movement_extraction.py
├── README.md
└── requirements.txt
```

## Tanggung Jawab Modul Utama

| Berkas | Tanggung Jawab |
|---|---|
| `app/main.py` | Menginisialisasi FastAPI dan menyediakan endpoint. |
| `app/schemas/chat.py` | Mendefinisikan skema permintaan dan respons chat. |
| `app/services/chat_service.py` | Mengatur proses klasifikasi, pengambilan data, dan pemformatan respons. |
| `app/services/ds_client.py` | Berkomunikasi dengan Data Science API. |
| `app/services/gemini_service.py` | Berisi integrasi Gemini API. |
| `app/services/intent_classifier.py` | Mengimplementasikan Keyword Baseline, pemuatan SVM, penanganan confidence, dan pemilihan classifier. |
| `app/services/response_formatter.py` | Menyusun hasil analitik menjadi respons yang mudah dibaca. |
| `experiments/intent_classification/train_compare_models.py` | Melatih dan membandingkan kandidat model machine learning. |
| `experiments/intent_classification/evaluate_keyword_vs_ml.py` | Mengevaluasi baseline dan artefak model ML yang tersimpan tanpa pelatihan ulang. |
| `experiments/intent_classification/data/intent_dataset.csv` | Dataset intent yang disusun secara manual. |
| `experiments/intent_classification/data/DATASET_CARD.md` | Mendokumentasikan penyusunan dataset dan keterbatasannya. |

# 17. Instalasi dan Konfigurasi

## 17.1 Persyaratan

- Git.
- Python dengan versi yang kompatibel dengan dependensi pada `requirements.txt`.
- pip.
- Akses ke Data Science API untuk permintaan analitik operasional.
- Kredensial Gemini API hanya diperlukan jika fungsionalitas Gemini digunakan.

Gunakan virtual environment khusus untuk AI Service.

Jangan menggunakan ulang environment pada root proyek atau virtual environment milik Data Science.

## 17.2 Clone Repository

```bash
git clone https://github.com/CIFITNIKS/apotek-sync-ai.git
cd apotek-sync-ai/ai-service
```

Jika repository sudah di-clone, masuk ke direktori `ai-service` yang sudah tersedia.

## 17.3 Membuat Virtual Environment

Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Linux/macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

## 17.4 Instalasi Dependensi

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Verifikasi konsistensi dependensi:

```bash
python -m pip check
```

## 17.5 Konfigurasi Environment Variables

Buat `.env` berdasarkan `.env.example`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Atur nilai yang diperlukan sesuai petunjuk pada `.env.example`.

Contoh konfigurasi operasional dan classifier:

```env
DS_API_BASE_URL=http://127.0.0.1:8001/api/v1/ds

INTENT_CLASSIFIER=svm
INTENT_SVM_CONFIDENCE_THRESHOLD=0.60
```

Konfigurasikan API key Gemini menggunakan nama variabel yang tepat sebagaimana didefinisikan dalam `.env.example` dan implementasi layanan Gemini pada proyek.

Jangan pernah melakukan commit terhadap berkas `.env`.

## 17.6 Memverifikasi Lingkungan

```bash
python -c "import pandas, numpy, sklearn, joblib, sentence_transformers, torch; print('Dependencies available')"
```

## 17.7 Menjalankan Data Science API

Jalankan Data Science API secara terpisah mengikuti petunjuk pada `data-science/README.md`.

API lokal diharapkan dapat diakses melalui alamat berikut:

```text
http://127.0.0.1:8001
```

AI Service dapat dijalankan tanpa Data Science API, tetapi permintaan analitik operasional tidak akan berhasil sampai API upstream tersedia.

## 17.8 Menjalankan AI Service

Jalankan perintah berikut dari direktori `ai-service`:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Dokumentasi yang tersedia:

- Pemeriksaan status: `http://localhost:8000/health`
- Swagger UI: `http://localhost:8000/docs`
- Skema OpenAPI: `http://localhost:8000/openapi.json`

# 18. Menjalankan Eksperimen Klasifikasi Intent

Jalankan perintah eksperimen dari direktori `ai-service`.

## 18.1 Memeriksa Dataset

```powershell
Get-ChildItem ".\experiments\intent_classification\data"
```

Berkas yang diharapkan:

```text
DATASET_CARD.md
intent_dataset.csv
split_summary.csv
```

## 18.2 Memeriksa Pembagian Dataset

```powershell
python -c "import pandas as pd; p='experiments/intent_classification/data/intent_dataset.csv'; d=pd.read_csv(p); print(d.groupby(['intent','split']).size().unstack(fill_value=0)); print('\nTotal:', len(d))"
```

Pastikan:

- Total 300 sampel.
- 240 sampel data latih.
- 60 sampel data uji.
- Enam kelas intent.
- 40 sampel data latih dan 10 sampel data uji untuk setiap kelas.

## 18.3 Melatih dan Membandingkan Model ML

```powershell
python ".\experiments\intent_classification\train_compare_models.py"
```

Skrip ini menjalankan pelatihan model, cross-validation, pemilihan hyperparameter, dan evaluasi pada data yang ditahan.

Skrip ini hanya perlu dijalankan ketika memang ingin melaksanakan eksperimen pelatihan.

Pada eksekusi Sentence Transformer pertama, encoder pra-latih mungkin akan diunduh.

## 18.4 Mengevaluasi Keyword Baseline dan Model ML yang Tersimpan

```powershell
python ".\experiments\intent_classification\evaluate_keyword_vs_ml.py"
```

Skrip ini melakukan langkah-langkah berikut:

1. Memuat dataset yang tersedia.
2. Memilih pembagian data uji tetap yang terdiri atas 60 sampel.
3. Memuat artefak model ML yang telah disimpan sebelumnya.
4. Menjalankan Keyword Baseline yang tersedia.
5. Mengevaluasi keempat pendekatan.
6. Menghitung metrik klasifikasi dan latensi.
7. Menyimpan hasil prediksi dan confusion matrix.

Skrip ini tidak melakukan pelatihan model atau penyetelan hyperparameter.

Direktori keluaran:

```text
experiments/intent_classification/artifacts/comparative_evaluation/
```

## 18.5 Memeriksa Artefak Evaluasi

```powershell
Get-ChildItem ".\experiments\intent_classification\artifacts\comparative_evaluation"
```

Keluaran penting:

| Artefak | Tujuan |
|---|---|
| `comparison_results.csv` | Metrik evaluasi komparatif. |
| `test_predictions.csv` | Label aktual dan hasil prediksi dari setiap pendekatan. |
| `evaluation_metadata.json` | Sidik jari dataset dan protokol evaluasi. |
| `*_confusion_matrix.csv` | Confusion matrix untuk seluruh pendekatan. |
| `*_classification_report.json` | Metrik klasifikasi untuk setiap kelas. |

## 18.6 Memeriksa Prediksi SVM yang Salah

```powershell
$pred = Import-Csv ".\experiments\intent_classification\artifacts\comparative_evaluation\test_predictions.csv"

$pred | Where-Object {
    $_.'TF-IDF + Calibrated Linear SVM' -ne $_.intent
} | Format-List *
```

Perintah ini mengidentifikasi pertanyaan pengujian yang salah diprediksi oleh classifier SVM sebelum penerapan threshold.

## 18.7 Mengevaluasi Ambang Batas Confidence

Threshold yang dikonfigurasi pada aplikasi dapat diperiksa menggunakan:

```powershell
@'
from app.services.intent_classifier import SVM_CONFIDENCE_THRESHOLD

print("SVM threshold:", SVM_CONFIDENCE_THRESHOLD)
'@ | python -
```

Pada evaluasi threshold yang didokumentasikan, data uji tetap diklasifikasikan menggunakan keluaran `predict_proba()` dari SVM.

Analisis ini mencakup:

- Prediksi diterima.
- Prediksi ambigu.
- Prediksi diterima yang benar.
- Prediksi diterima yang salah.
- Coverage.
- Akurasi prediksi diterima.

Jangan mengubah nilai threshold selama evaluasi dengan konfigurasi tetap.

# 19. Pengujian

## 19.1 Pengujian Otomatis AI Service

Jalankan dari direktori `ai-service` dengan virtual environment aktif:

```powershell
python test_ai_service.py
```

Hasil pengujian terakhir yang didokumentasikan:

| Metrik | Hasil |
|---|---:|
| Total test case | 78 |
| PASS | 78 |
| FAIL | 0 |
| ERROR | 0 |

Laporan pengujian disimpan pada `ai_service_test_report.csv`.

**Catatan:** hasil `78/78 PASS` menunjukkan seluruh assertion pada test case tersebut terpenuhi. Hasil ini tidak otomatis menjamin seluruh variasi bahasa alami, ketepatan isi data sumber, atau seluruh filter analitik sudah benar. Pengujian manual dan validasi data tetap diperlukan.

Pengujian tambahan yang tersedia:

```powershell
python test_intent_classifier.py
python test_movement_extraction.py
```

## 19.2 Pemeriksaan Status API

Saat AI Service sedang berjalan:

```powershell
Invoke-RestMethod -Uri "http://localhost:8000/health"
```

## 19.3 Pengujian melalui Swagger

Buka:

```text
http://localhost:8000/docs
```

Pilih `POST /chat`.

Contoh permintaan:

```json
{
  "question": "Bagaimana kondisi bisnis apotek?",
  "locale": "id-ID"
}
```

Data Science API juga harus tersedia agar respons analitik operasional dapat dihasilkan dengan sukses.

## 19.4 Pengujian melalui Express Backend

Endpoint aplikasi yang telah terintegrasi adalah:

```http
POST http://localhost:4000/api/v1/ai/chat
```

Endpoint ini memerlukan bearer token yang valid.

Contoh permintaan PowerShell dengan asumsi `$token` berisi access token yang valid:

```powershell
$body = @{
    question = "Obat apa yang perlu segera dipesan?"
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "http://localhost:4000/api/v1/ai/chat" `
    -Method POST `
    -Headers @{ Authorization = "Bearer $token" } `
    -ContentType "application/json" `
    -Body $body
```

Jangan pernah menyertakan access token atau kata sandi dalam sistem kontrol versi maupun dokumentasi.

## 19.5 Pengujian Classifier yang Telah Dilakukan

Enam skenario intent operasional berikut telah berhasil diuji menggunakan classifier SVM yang terintegrasi:

| Intent | Contoh Pertanyaan | Hasil |
|---|---|---|
| `top_selling_products` | Produk terlaris di apotek apa saja? | Berhasil |
| `sales_trend` | Bagaimana tren penjualan apotek? | Berhasil |
| `stock_movement` | Bagaimana pergerakan stok obat? | Berhasil |
| `procurement_recommendation` | Obat apa yang perlu segera dipesan? | Berhasil |
| `business_summary` | Bagaimana kondisi bisnis apotek? | Berhasil |
| `product_catalog` | Berapa harga obat yang tersedia? | Berhasil |

Pertanyaan medis yang tidak didukung juga telah diuji:

| Pertanyaan | Hasil yang Diharapkan | Hasil Aktual |
|---|---|---|
| Berapa dosis obat untuk anak? | `unsupported` | Berhasil |

Classifier dan integrasi aplikasi telah diuji melalui:

- Direct classifier tests.
- Layanan Chat tests.
- FastAPI Swagger.
- Express Backend integration.

## 19.6 Pengujian Penanganan Kesalahan Tambahan

Skenario tambahan yang telah diuji meliputi:

- Unsupported questions.
- Ambiguous questions.
- Data Science mengembalikan hasil kosong.
- Data Science API tidak tersedia.
- Invalid upstream response structures.
- Response formatter exceptions.

Pengujian ini menunjukkan perilaku penanganan kesalahan yang telah diimplementasikan, tetapi tidak menggantikan pengujian keamanan, performa, dan penerimaan produksi yang lebih menyeluruh.

# 20. Keterbatasan

1. **Analitik historis:** Hasil bergantung pada periode dan snapshot data yang disediakan oleh Data Science API.
2. **Snapshot stok:** Nilai stok hasil analitik belum tentu mencerminkan ketersediaan persediaan secara real-time.
3. **Ketidakpastian peramalan:** Nilai WAPE peramalan permintaan yang dilaporkan sekitar 78,11%. Rekomendasi pengadaan memerlukan verifikasi oleh manusia.
4. **Ambiguitas intent:** Pertanyaan dengan makna yang mirip masih dapat salah diklasifikasikan.
5. **Ambang batas confidence:** Nilai confidence bukan jaminan bahwa prediksi yang dihasilkan benar.
6. **Dataset eksperimen:** Dataset berisi 300 pertanyaan yang disusun secara manual dan bukan pengganti data pertanyaan pengguna sebenarnya.
7. **Cakupan intent terbatas:** Tolok ukur hanya mencakup enam kelas intent operasional yang didukung.
8. **Validasi eksternal:** Evaluasi independen menggunakan pertanyaan pengguna tambahan masih diperlukan.
9. **Penggunaan Gemini:** Modul integrasi Gemini tersedia, tetapi respons operasional terutama menggunakan klasifikasi, pengambilan data dari DS API, dan pemformatan deterministik.
10. **Variasi bahasa alami:** Seluruh test case otomatis dapat lulus, tetapi variasi frasa di luar dataset pengujian tetap dapat menghasilkan intent atau parameter filter yang tidak sesuai. Validasi manual tetap diperlukan.
11. **Kualitas data sumber:** Nilai stok negatif, satuan produk yang tidak konsisten, atau data operasional yang belum lengkap dapat memengaruhi hasil analitik. Validasi harus dilakukan pada sumber data dan pipeline Data Science.
12. **Autentikasi layanan:** Validasi token layanan yang dikirim Express pada sisi AI Service harus diimplementasikan dan diuji sebelum penerapan ke lingkungan produksi.
13. **Keputusan operasional:** Rekomendasi persediaan dan pengadaan harus diverifikasi oleh petugas apotek yang berwenang.

# 21. Pengembangan Selanjutnya

- Mengumpulkan pertanyaan pengguna nyata yang disusun secara independen atau diperoleh dengan persetujuan untuk validasi eksternal.
- Memperluas dataset intent dengan variasi bahasa yang lebih beragam.
- Mengevaluasi performa classifier pada pertanyaan di luar cakupan dan pertanyaan dengan lebih dari satu intent.
- Menganalisis pasangan intent yang ambigu, terutama pergerakan stok, tren penjualan, dan pengadaan.
- Mengevaluasi kalibrasi confidence menggunakan dataset independen yang lebih besar.
- Meningkatkan mekanisme klarifikasi untuk pertanyaan ambigu.
- Mengimplementasikan dan memverifikasi validasi token antarlayanan.
- Meningkatkan pemantauan dan pencatatan log terstruktur.
- Memperluas fungsionalitas generative AI pada bagian yang memberikan manfaat terukur.
- Mengintegrasikan informasi persediaan real-time melalui backend operasional jika tersedia.
- Melakukan pengujian performa, keamanan, dan penerapan secara lebih menyeluruh.

# 22. Referensi dan Sumber Data

Bagian ini mendokumentasikan library perangkat lunak utama, sumber daya model pra-latih, dan sumber data proyek yang digunakan oleh AI Service. Tautan mengarah ke dokumentasi resmi jika tersedia.

## 22.1 Pustaka dan Framework Python

| Library / Framework | Penggunaan pada AI Service | Sumber Resmi |
|---|---|---|
| FastAPI | Kerangka kerja REST API dan penyajian model. | [FastAPI Documentation](https://fastapi.tiangolo.com/) |
| Uvicorn | Server ASGI untuk menjalankan FastAPI. | [Uvicorn Documentation](https://www.uvicorn.org/) |
| Pydantic | Validasi skema permintaan dan respons. | [Pydantic Documentation](https://docs.pydantic.dev/) |
| HTTPX | Komunikasi HTTP dengan Data Science API. | [HTTPX Documentation](https://www.python-httpx.org/) |
| python-dotenv | Memuat variabel lingkungan lokal dari `.env`. | [python-dotenv](https://github.com/theskumar/python-dotenv) |
| Google Gen AI SDK | Integrasi dengan Gemini API. | [Google Gen AI SDK Documentation](https://googleapis.github.io/python-genai/) |
| NumPy | Operasi numerik yang digunakan dalam eksperimen. | [NumPy Documentation](https://numpy.org/doc/) |
| pandas | Pemuatan dan pemeriksaan dataset serta pemrosesan hasil evaluasi. | [pandas Documentation](https://pandas.pydata.org/docs/) |
| scikit-learn | TF-IDF, Logistic Regression, Linear SVM terkalibrasi, cross-validation, dan metrik evaluasi. | [scikit-learn Documentation](https://scikit-learn.org/stable/) |
| Joblib | Penyimpanan dan pemuatan artefak machine learning yang telah dilatih. | [Joblib Documentation](https://joblib.readthedocs.io/) |
| Sentence Transformers | Pembuatan embedding kalimat multibahasa untuk kandidat model ketiga. | [Sentence Transformers Documentation](https://www.sbert.net/) |
| PyTorch | Runtime deep learning yang digunakan oleh ekosistem Sentence Transformers. | [PyTorch Documentation](https://pytorch.org/docs/stable/index.html) |

Versi paket yang terpasang ditentukan oleh environment proyek dan proses instalasi dependensi. Tautan ini merujuk pada dokumentasi library terkait, bukan berarti setiap library dipanggil secara langsung pada setiap permintaan operasional.

## 22.2 Model Sentence Transformer Pra-latih

Eksperimen Sentence Transformer menggunakan model multibahasa pra-latih berikut:

| Properti | Nilai |
|---|---|
| Identifier model | `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` |
| Model card | [Hugging Face Model Card](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) |
| Keluarga model | Multilingual MiniLM |
| Dimensi embedding | 384 |
| Bahasa yang didukung | 50 bahasa, sebagaimana tercantum pada model card |
| Direktori artefak lokal | `experiments/intent_classification/artifacts/model_3_sentence_transformer_encoder/` |

Model dimuat dalam eksperimen pelatihan menggunakan kode berikut:

```python
from sentence_transformers import SentenceTransformer

EMBEDDING_MODEL_NAME = (
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
)

embedder = SentenceTransformer(EMBEDDING_MODEL_NAME)
```

Encoder menghasilkan sentence embedding. Embedding tersebut digunakan sebagai fitur masukan bagi classifier Logistic Regression pada Model 3. Dalam eksperimen ini, encoder pra-latih tidak menjalani fine-tuning menggunakan dataset intent.

Model card menjelaskan model sentence embedding berdimensi 384 serta menyediakan petunjuk penggunaan dan informasi sitasi. Lihat [model card resmi](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) untuk informasi lebih lanjut.

Direktori encoder lokal eksperimen berisi konfigurasi model dan modul pooling yang telah diunduh. Salinan lokal tersebut digunakan oleh proyek untuk evaluasi berikutnya.

## 22.3 Gemini API

Integrasi Gemini menggunakan Google Gen AI SDK. Lihat dokumentasi resmi untuk mengetahui model yang didukung, penggunaan API, dan autentikasi:

- [Google Gen AI SDK](https://googleapis.github.io/python-genai/)
- [Gemini API Documentation](https://ai.google.dev/gemini-api/docs)

Nama model dikonfigurasi melalui variabel lingkungan lokal `GEMINI_MODEL`. API key harus dijaga kerahasiaannya dan tidak boleh dicantumkan dalam README ini atau di-commit ke sistem kontrol versi.

## 22.4 Sumber Data Proyek

| Sumber Data | Penggunaan | Kepemilikan / Dokumentasi |
|---|---|---|
| `Gen_Z_Punya.xlsx` | Sumber operasional yang digunakan pipeline Data Science untuk informasi penjualan, persediaan, rekap kas, dan harga produk. | Apotek Gen Z / tim Data Science; lihat dokumentasi repository Data Science. |
| `Belanja_Obat.xlsx` | Sumber data pengadaan yang digunakan pipeline Data Science. | Apotek Gen Z / tim Data Science. |
| `intent_dataset.csv` | Dataset tolok ukur yang ditulis dan diberi label secara manual untuk eksperimen klasifikasi enam kelas intent. | Eksperimen AI Service; lihat `experiments/intent_classification/data/DATASET_CARD.md`. |

Berkas Excel operasional merupakan sumber data internal proyek, bukan dataset publik. Berkas tersebut diproses oleh tim Data Science dan tidak dibaca secara langsung oleh AI Service. Penggunaan serta definisi field-nya perlu didokumentasikan dalam data dictionary dan data contract internal.

Dataset klasifikasi intent disusun secara manual untuk eksperimen ini. Dataset tersebut tidak diambil melalui scraping situs publik atau diekstrak dari percakapan pelanggan sebenarnya.

## 22.5 Dokumentasi Dataset dan Eksperimen

- [Intent Dataset Card](experiments/intent_classification/data/DATASET_CARD.md)
- [Intent Dataset](experiments/intent_classification/data/intent_dataset.csv)
- [Dataset Split Summary](experiments/intent_classification/data/split_summary.csv)
- [Data Science README](../data-science/README.md)
- [Data Science Data Dictionary](../data-science/DATA_DICTIONARY.md)
- [Data Science Data Contract](../data-science/DATA_CONTRACT.md)

Tautan relatif ke dokumentasi Data Science mengasumsikan direktori `ai-service` dan `data-science` berada sejajar. Sesuaikan jalurnya jika struktur repository berubah.

---

# 23. Kontributor

**Arvin Farrel Pramuditya**

**Muhammad Abid Huzaifi**

Kontribusi dalam pengembangan AI Service meliputi:

- Pengembangan klasifikasi intent.
- Pengembangan AI Service.
- Evaluasi model machine learning.
- Integrasi Gemini.
- Komunikasi REST API.
- Pemformatan respons.
- Penanganan ambiguitas berbasis confidence.
- Integrasi dengan Express Backend dan Data Science API.

---

**Proyek:** ApotekSync AI

**Program:** Dicoding Asah 2026 Capstone

**Mitra Proyek:** Apotek Gen Z

*Dokumentasi ini diperbarui mengikuti perubahan implementasi, eksperimen, pengujian, dan arsitektur. Seluruh hasil eksperimen harus mencerminkan pengujian yang benar-benar telah dilakukan dan protokol evaluasi yang terdokumentasi.*
