# ApotekSync AI — Data Science

**Capstone Asah 2026 led by Dicoding · Tim A26-CS239 · UMKM: Apotek Gen Z**
Learning Path Data Science: Muhammad Aufa Fadhlillah Hafizh, Aurelia Jenges Pirenaningtyas

Folder ini berisi seluruh pekerjaan Data Science untuk ApotekSync AI:
audit & cleaning data Excel apotek → analisis pertanyaan bisnis → model (forecasting, classification, clustering) →
dasbor Streamlit → API + file JSON untuk tim Full-stack dan Gen AI.

| Link | |
|---|---|
| Dasbor | `https://<nama-app>.streamlit.app` *(isi setelah deploy, lihat [DEPLOY.md](DEPLOY.md))* |
| API (Swagger) | `https://<url-api>/docs` *(isi setelah deploy)* |
| Notebook | [`notebooks/ApotekSync_DS.ipynb`](notebooks/ApotekSync_DS.ipynb) |
| Kontrak data | [`DATA_CONTRACT.md`](DATA_CONTRACT.md) |
| Kamus data | [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) |
| Peta checklist | [`CHECKLIST_DS.md`](CHECKLIST_DS.md) |

## 1. Masalah UMKM & peran data
Apotek Gen Z (buka 24 Mei 2026) mencatat penjualan, stok, dan harga secara manual di Excel. Masalah prioritas dari
wawancara dengan pendiri (Ka Ilham, 27 Okt 2026):
1. **Selisih stok** antara stok fisik dan Excel, karena ada penjualan yang tidak dicatat per obat.
2. **Harga** jual diperbarui manual setiap harga modal dari PBF berubah, sehingga pembukuan dikerjakan dua kali.
3. **Kedaluwarsa** dipantau manual.

**Peran data:** mengukur besarnya masalah (baseline), menyediakan data yang benar untuk aplikasi, insight untuk pemilik,
prediksi untuk fitur rekomendasi SP & status obat, konteks untuk asisten AI, dan evaluasi dampak setelah aplikasi dipakai.

## 2. Alur kerja & pertanyaan bisnis
Audit struktur data → cleaning → kamus data → EDA → pertanyaan bisnis (periode data 24 Mei – 30 Nov 2026, prediksi 1–28 Des 2026):

| # | Pertanyaan | `analysis_type` | Metode |
|---|---|---|---|
| Q1 | Produk apa yang paling laku tiap bulan? | `top_selling_products` | Agregasi |
| Q2 | Bagaimana tren penjualan, dan hari apa paling ramai? | `sales_trend` | Agregasi time series |
| Q3 | Obat mana yang bergerak cepat, lambat, atau tidak bergerak? | `stock_movement` | Clustering + classification |
| Q4 | Obat apa yang perlu dipesan ke PBF bulan depan, dan berapa banyak? | `procurement_recommendation` | Forecasting |

## 3. Temuan utama
| | Temuan | Rekomendasi |
|---|---|---|
| Pencatatan | **23,8%** omzet (Rp22,8 jt) tidak dirinci per obat; puncaknya **56% di Agustus**. Akhir Agustus **110 obat** stoknya tidak sesuai catatan. | Semua penjualan lewat kasir yang otomatis mengurangi stok + stock opname rutin. KPI: % tidak dirinci → 0. |
| Harga | **96 obat (14%)** harganya diganti manual antarbulan. 25 obat bermargin < 30%, 6 negatif (salah konversi satuan). | Harga jual otomatis dari modal + PPN + margin, dengan riwayat & peringatan margin. |
| Q1 | Terlaris: produk murah & musiman (Komix, Vicee, Imboost). Long tail panjang: 187 obat tidak pernah laku. | Jaga stok 10 obat teratas bulan berjalan. |
| Q2 | Omzet Sep–Nov ±Rp3 jt/minggu; **Minggu** paling ramai (+46% dari rata-rata). | Siapkan stok & petugas sebelum akhir pekan. |
| Q3 | 45 obat *fast*, 128 *medium*, 217 *slow*, **330 *dead*** (menahan ±Rp48 jt nilai stok). | Stop pembelian obat *dead*; catat expiry & batch saat terima barang. |
| Q4 | 27 obat perlu dipesan segera, 20 masuk SP berikutnya, 17 perlu dicek (stok negatif). | Pakai `procurement_recommendation` sebagai draf SP. |

## 4. Model
Panel mingguan 720 obat × 27 minggu, ±85% minggu tanpa penjualan (permintaan *intermittent*). Split berbasis waktu dengan
jeda 4 minggu + `assert` anti-kebocoran; fitur harga memakai harga yang berlaku saat minggu potong.

| Tugas | Model terpilih | Metrik (data uji) | Pembanding |
|---|---|---|---|
| Forecasting unit 4 minggu | **Moving Average 12 minggu** | WAPE 78,1% (obat aktif ±65%) | 9 konfigurasi: naive, MA 4/8/12, RandomForest & HistGB (tanpa/dengan FE), ensemble |
| Classification laku/tidak | **Logistic Regression** | F1 0,65 · ROC-AUC 0,80 | Baseline aturan (F1 0,62), RandomForest |
| Clustering segmen obat | **KMeans k=4** | Silhouette ±0,47 | k = 2–7 (elbow & silhouette) |

Feature engineering menurunkan WAPE model ML **23–27 poin**, tapi model ML belum mengalahkan MA-12 karena riwayat masih
pendek dan penjualan per obat sangat jarang. Perbandingan diulang otomatis setiap data baru masuk.

**Keterbatasan:** riwayat ±6 bulan; penjualan "Tambahan" tidak dirinci per obat (permintaan sebenarnya lebih tinggi);
stockout tercatat 0; tidak ada data kedaluwarsa; label bentuk sediaan berbasis kata kunci.

## 5. Sumber data
| File | Sumber | Isi |
|---|---|---|
| `data/raw/Gen_Z_Punya.xlsx` | **Data primer** dari pemilik Apotek Gen Z | Penjualan harian per obat Mei–Nov 2026, rekap kas, stok, harga |
| `data/raw/Belanja_Obat.xlsx` | **Data primer** dari pemilik Apotek Gen Z | Pesanan ke PBF 11 Jun 2026, pemetaan nama obat ↔ katalog PBF |

Tidak ada data dummy atau data publik. Data tidak memuat informasi pelanggan atau resep.
> Jika repo tim bersifat publik, pastikan pemilik apotek mengizinkan file Excel ini diunggah.

## 6. Struktur folder
```
data-science/
├── notebooks/ApotekSync_DS.ipynb   seluruh proses + penjelasan + hasil (jalan di Colab maupun lokal)
├── src/
│   ├── cleaning.py                 pembacaan & pembersihan Excel, nama baku, label bentuk sediaan
│   ├── validation.py               cek konsistensi & kecocokan dengan rekap pemilik
│   ├── modeling.py                 panel mingguan, feature engineering, split, forecasting, klasifikasi, clustering
│   ├── exports.py                  JSON sesuai kontrak data
│   └── pipeline.py                 menjalankan semuanya (dipakai dasbor & API)
├── dashboard/app.py                dasbor Streamlit
├── api/main.py                     FastAPI untuk backend Express & AI Service
├── data/raw/                       Excel asli
├── data/processed/                 CSV bersih, data latih/uji, perbandingan model
├── exports/                        JSON/JSONL untuk Full-stack & Gen AI (+ meta.json)
├── reports/figures/                grafik dari notebook
├── tests/                          tes pipeline & API
├── DATA_CONTRACT.md · DATA_DICTIONARY.md · CHECKLIST_DS.md · DEPLOY.md
└── requirements.txt
```

## 7. Cara menjalankan
```bash
cd data-science
pip install -r requirements.txt

python src/pipeline.py                         # olah ulang data + model + semua ekspor (±15 detik)
streamlit run dashboard/app.py                 # dasbor: http://localhost:8501
uvicorn api.main:app --port 8001               # API:    http://localhost:8001/docs
python -m pytest tests -q                      # tes pipeline & API
jupyter notebook notebooks/ApotekSync_DS.ipynb # notebook (atau upload ke Google Colab → Run all)
```
**Memperbarui data:** unggah Excel terbaru (format sama) lewat sidebar dasbor, `POST /api/v1/ds/refresh`, atau ganti file di
`data/raw/` lalu jalankan `python src/pipeline.py`. Sheet bulanan baru (mis. Desember) terdeteksi otomatis.

Notebook dan `src/pipeline.py` menjalankan langkah yang sama; hasil keduanya sudah dicek **identik** (14 CSV + 6 JSON).

Panduan deploy dasbor & API serta integrasi dengan backend: [DEPLOY.md](DEPLOY.md).
