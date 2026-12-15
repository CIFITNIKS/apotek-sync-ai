# Panduan Memasukkan ke Repo Tim, Deploy, dan Integrasi

Urutan: **(1) masukkan ke repo tim → (2) deploy dasbor → (3) deploy API → (4) integrasi dengan backend → (5) update dokumen.**

## 1. Masukkan ke repo tim (folder `data-science/`)
Repo tim berbentuk monorepo: setiap learning path punya folder sendiri. Isi folder ini menjadi isi folder `data-science/`
di repo tim.

**Lewat web GitHub (tanpa git):**
1. Buka repo tim → masuk ke folder `data-science/` → **Add file → Upload files**.
2. Drag semua isi folder ini (`notebooks`, `src`, `dashboard`, `api`, `data`, `exports`, `reports`, `tests`, `.streamlit`,
   semua file `.md`, `requirements.txt`, `pytest.ini`, `.gitignore`).
3. Di bawah, pilih **Create a new branch … and start a pull request**, beri nama mis. `ds-aurel`.
4. **Propose changes → Create pull request**, lalu minta teman tim mereview dan merge.

**Lewat git (terminal):**
```bash
git clone <url-repo-tim> && cd <nama-repo>
git checkout -b ds-aurel
# salin isi folder ini ke data-science/
git add data-science && git commit -m "feat(ds): pipeline, dasbor, API, kontrak data v2"
git push -u origin ds-aurel        # lalu buat pull request di GitHub
```

> Jika repo tim publik, pastikan pemilik apotek mengizinkan `data/raw/*.xlsx` ikut diunggah. Jika tidak, keluarkan file
> Excel dari repo dan unggah lewat sidebar dasbor setelah deploy.

## 2. Deploy dasbor (Streamlit Community Cloud, gratis)
1. Masuk ke https://share.streamlit.io dengan akun GitHub yang punya akses ke repo tim.
2. **Create app → Deploy a public app from GitHub**, lalu isi:
   - Repository: repo tim · Branch: `main` (setelah PR di-merge)
   - Main file path: `data-science/dashboard/app.py`
3. Pilih Python 3.11 atau 3.12 di *Advanced settings*, lalu **Deploy**.
   Library dibaca dari `data-science/dashboard/requirements.txt` (salinan sama dengan `requirements.txt`).
4. Pemuatan pertama ±15–30 detik karena pipeline dan model dijalankan, setelah itu cepat (cache).
5. Catat URL-nya, mis. `https://apoteksync-genz.streamlit.app`.

URL untuk iframe: tambahkan `?embed=true`.

## 3. Deploy API (FastAPI)
Bisa di platform mana pun yang menjalankan Python web service (mis. Render, Railway, Hugging Face Spaces).
Pengaturan yang dibutuhkan:

| Pengaturan | Nilai |
|---|---|
| Root directory | `data-science` |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn api.main:app --host 0.0.0.0 --port $PORT` |
| Environment variable (opsional) | `DS_API_KEY` = kunci rahasia untuk melindungi `POST /refresh` |
| Environment variable (opsional) | `DS_CORS_ORIGINS` = domain aplikasi web, mis. `https://apoteksync.vercel.app` |

File `render.yaml` berisi konfigurasi yang sama untuk Render (agar dipakai sebagai *Blueprint*, file ini perlu berada di
root repo; jika tidak, isi pengaturan di atas secara manual).

Setelah deploy, cek `https://<url-api>/api/v1/ds/health` → harus `{"status": "ok", ...}`, dan buka `/docs`.

> Di layanan gratis, disk biasanya tidak permanen: hasil `POST /refresh` bisa hilang saat server restart, lalu API kembali
> memakai `exports/` dari repo. Untuk pembaruan permanen: jalankan `python src/pipeline.py` di laptop, commit folder
> `exports/`, lalu push.

## 4. Integrasi dengan backend Express (tim Full-stack)
**Rekomendasi SP di halaman Stok:**
```js
// .env backend:  DS_API_URL=https://<url-api>
router.get('/api/stok/rekomendasi-sp', async (req, res) => {
  const url = `${process.env.DS_API_URL}/api/v1/ds/procurement-recommendation?status=order_now,next_po`;
  const r = await fetch(url);
  const body = await r.json();
  if (!r.ok) return res.status(r.status).json(body);   // body.detail berisi pesan error untuk pengguna
  res.json(body);   // { analysis_type, period, forecast_window, products: [...], data_source }
});
```
Endpoint lain mengikuti pola yang sama (lihat `DATA_CONTRACT.md` §4): `top-selling-products`, `sales-trend`,
`stock-movement`, `business-summary`, `product-catalog`.

**Dasbor di halaman Owner:**
```html
<iframe src="https://<nama-app>.streamlit.app/?embed=true" style="width:100%;height:1400px;border:0"></iframe>
```

**AI Service (tim Gen AI):** ambil `GET /api/v1/ds/product-catalog?limit=1000` untuk RAG (kolom `text`) dan
`GET /api/v1/ds/business-summary` untuk konteks prompt.

## 5. Setelah semuanya jalan
- Isi link dasbor & API di `README.md` (tabel paling atas).
- Ubah status 🤝 menjadi ✅ di `CHECKLIST_DS.md` untuk #12 dan #21, dan #13 setelah tabel persetujuan `DATA_CONTRACT.md` diisi.
- Simpan bukti integrasi (screenshot halaman Owner dengan iframe dan halaman Stok dengan rekomendasi SP).
