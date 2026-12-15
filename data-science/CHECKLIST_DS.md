# Peta Bukti Checklist — Data Science

Status:
- ✅ selesai dan bisa dibuktikan dari repo
- 🤝 bagian DS selesai, tetapi butuh tindakan/konfirmasi tim lain sebelum dicentang (lihat bagian bawah)

Nomor "Cell" merujuk ke komentar `[Cell N]` di `notebooks/ApotekSync_DS.ipynb`.

## Main Quest (wajib)
| # | Checklist | Bukti | Status |
|---|---|---|---|
| 1 | Mengidentifikasi & menganalisis bersama tim masalah UMKM dan peran data | Notebook bagian A (konteks, 3 masalah hasil wawancara, tabel peran data), README §1 | ✅ |
| 2 | Merumuskan pertanyaan bisnis | Notebook bagian B (cara merumuskan setelah audit & EDA) & 5.9 (tabel SMART Q1–Q4), README §2 | ✅ |
| 3 | Seluruh tahapan data wrangling | Notebook bagian 1 (audit: 10 masalah, Cell 3–11), 2 (cleaning: Cell 12–24), 6 (transformasi panel mingguan); kode bersama di `src/cleaning.py` | ✅ |
| 4 | Mengolah & menganalisis data + penjelasan proses & hasil | Notebook bagian 5 (EDA 5.1–5.8 + insight tiap grafik, termasuk selisih stok & perubahan harga) dan 10 (jawaban Q1–Q4) | ✅ |
| 5 | Temuan & rekomendasi yang mudah dipahami & relevan dengan solusi tim | Insight di tiap bagian, jawaban Q1–Q4, notebook bagian 11, README §3, dasbor | ✅ |
| 6 | Data/hasil analisis untuk tim lain + cara penggunaannya | `data/processed/*.csv`, `exports/*.json(l)`, `api/main.py`; cara pakai di notebook 10.5–10.6, `DATA_CONTRACT.md`, `DATA_DICTIONARY.md` | ✅ |
| 7 | Memeriksa ketepatan data & hasil analisis | Notebook bagian 2.8 (14 cek konsistensi otomatis) & 3 (omzet = "Omset Perbulan" pemilik, selisih Rp0; 191/191 hari cocok); `tests/` memastikan pipeline = notebook | ✅ |

## Side Quest — Dasbor untuk Memantau Bisnis
| # | Checklist | Bukti | Status |
|---|---|---|---|
| 8 | Dasbor interaktif (Streamlit) | `dashboard/app.py`: 5 tab (Penjualan, Stok & Pergerakan, Harga & Margin, Prediksi & SP, Kualitas Data) | ✅ |
| 9 | Indikator bisnis + filter relevan | 8 KPI (omzet, % tidak dirinci, unit, omzet/minggu, obat terjual, nilai stok *dead*, obat perlu dipesan, stok negatif); filter rentang tanggal, kelompok produk, kelas pergerakan, cari obat, slider batas margin, status SP, pilih obat | ✅ |
| 10 | Pembaruan data via unggah file / koneksi sumber data | Sidebar dasbor "Perbarui data" (unggah Excel → seluruh pipeline & model dihitung ulang); `POST /api/v1/ds/refresh` | ✅ |
| 11 | Memprioritaskan data primer UMKM | Seluruh analisis memakai Excel asli Apotek Gen Z; semua keluaran berlabel `data_source: "operational"` (README §5) | ✅ |
| 12 | Mengintegrasikan dasbor ke aplikasi web bersama Full-stack | Dasbor siap deploy + snippet iframe (`DEPLOY.md` §2 & §4, `DATA_CONTRACT.md` §4). **Perlu:** deploy & pemasangan iframe oleh Full-stack | 🤝 |

## Side Quest — Penyediaan Data untuk Model AI
| # | Checklist | Bukti | Status |
|---|---|---|---|
| 13 | Menyepakati kebutuhan & format data dengan Gen AI; data dummy/publik diberi label | `DATA_CONTRACT.md` §2–3 (amplop JSON, katalog RAG, ringkasan bisnis, aturan asisten, label `synthetic`/`public`); notebook 10.5 & 10.7. **Perlu:** tabel persetujuan diisi & notulen disimpan | 🤝 |
| 14 | Pelabelan, transformasi, atau feature engineering | Label `bentuk_sediaan` (2.7c) & `movement_class` (9.3); standarisasi nama/satuan (2.1–2.3); panel mingguan (6); 12 fitur riwayat + one-hot bentuk sediaan (7) | ✅ |
| 15 | Kamus data | `DATA_DICTIONARY.md` (10 tabel) + `data/processed/data_dictionary.csv` (notebook bagian 4) | ✅ |
| 16 | Pembagian train/test & mencegah kebocoran | Notebook bagian 8: split berbasis waktu, jeda 4 minggu, `assert`, harga berlaku per minggu potong; `data/processed/model_train.csv` & `model_test.csv`; `tests/test_pipeline.py` | ✅ |

## Side Quest — Model Prediksi untuk Fitur Aplikasi
| # | Checklist | Bukti | Status |
|---|---|---|---|
| 17 | Model classification/regression/forecasting sesuai kebutuhan fitur | Forecasting (regresi) unit 4 minggu → rekomendasi SP (9.1); classification laku/tidak → peluang laku (9.2); clustering → status pergerakan obat (9.3); `src/modeling.py` | ✅ |
| 18 | Feature engineering & evaluasi pengaruhnya | Tanpa vs dengan FE: WAPE RandomForest 115,1% → 91,9%, HistGB 116,0% → 89,5%; feature importance (9.1) | ✅ |
| 19 | Menguji model pada data yang tidak dipakai training | Data uji 5 minggu potong terakhir; MAE, RMSE, WAPE, precision, recall, F1, ROC-AUC, silhouette; evaluasi per segmen & backtest (9.1–9.3) | ✅ |
| 20 | Membandingkan model & menjelaskan keterbatasan | 9 konfigurasi forecasting, 3 klasifikasi, k = 2–7 clustering; interpretasi & keterbatasan (9, 11, README §4) | ✅ |
| 21 | Mengintegrasikan hasil prediksi ke aplikasi web bersama Full-stack | `api/main.py` (`GET /api/v1/ds/procurement-recommendation`, Swagger `/docs`) + `exports/procurement_recommendation.json`; contoh kode Express di `DEPLOY.md` §4. **Perlu:** deploy API & pemanggilan dari backend | 🤝 |

### Yang perlu dilakukan tim sebelum mencentang 🤝
1. **#12:** deploy dasbor ke Streamlit Community Cloud (`DEPLOY.md` §2), lalu Full-stack memasang iframe di halaman Owner.
2. **#13:** bahas `DATA_CONTRACT.md` dengan Abid & Arvin, isi tabel persetujuan, simpan notulen/screenshot.
3. **#21:** deploy `api/` (`DEPLOY.md` §3), lalu Full-stack memanggil `/api/v1/ds/procurement-recommendation` dari backend dan menampilkannya di halaman Stok.

Setelah semuanya selesai: ganti 🤝 jadi ✅ dan tambahkan link dasbor, link API, dan link notulen di tabel atas & README.
