"""
API Data Science ApotekSync AI — dipanggil oleh backend Express (tim Full-stack) dan AI Service (tim Gen AI).

Jalankan dari folder data-science:   uvicorn api.main:app --port 8001
Dokumentasi interaktif (Swagger):    http://localhost:8001/docs

Setiap respons memakai amplop kontrak data tim: `analysis_type`, `period`, isi data, `data_source`.
Data dibaca dari folder `exports/` yang dibuat oleh `python src/pipeline.py`.
"""
from __future__ import annotations

import json
import math
import os
import sys
import tempfile
from copy import deepcopy
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src import pipeline  # noqa: E402

EXPORT = Path(os.getenv('DS_EXPORT_DIR', ROOT / 'exports'))
API_KEY = os.getenv('DS_API_KEY')            # jika diisi, endpoint /refresh wajib header X-API-Key
FILE_JSON = [
    'top_selling_products',
    'sales_trend',
    'stock_movement',
    'procurement_recommendation',
    'business_summary'
]

app = FastAPI(
    title='ApotekSync AI — Data Science API',
    version='2.0.0',
    description='Hasil analisis & prediksi Data Science untuk backend Express dan AI Service. '
                'Semua data berasal dari data primer Apotek Gen Z (`data_source: "operational"`).',
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv('DS_CORS_ORIGINS', '*').split(','),
    allow_methods=['GET', 'POST'],
    allow_headers=['*']
)

_DATA: dict = {}


# ------------------------------------------------------------------------------------------------
# UTILITAS PEMBERSIHAN DATA
# ------------------------------------------------------------------------------------------------

def clean_value(value):
    """
    Membersihkan nilai NaN dan Infinity secara rekursif
    agar seluruh respons dapat diserialisasi menjadi JSON.

    Nilai non-finite diubah menjadi None (JSON null).
    Struktur dictionary, list, dan data lainnya tetap dipertahankan.
    """
    if isinstance(value, dict):
        return {
            key: clean_value(val)
            for key, val in value.items()
        }

    if isinstance(value, list):
        return [
            clean_value(item)
            for item in value
        ]

    if isinstance(value, float) and not math.isfinite(value):
        return None

    return value


# ------------------------------------------------------------------------------------------------
# PEMUATAN DATA
# ------------------------------------------------------------------------------------------------

def muat_ulang() -> None:
    """Membaca semua file ekspor ke memori. Jika belum ada, pipeline dijalankan dari data/raw."""
    if not (EXPORT / 'meta.json').exists():
        raw = ROOT / 'data' / 'raw'

        if not (raw / 'Gen_Z_Punya.xlsx').exists():
            _DATA.clear()
            return

        belanja = raw / 'Belanja_Obat.xlsx'

        pipeline.run(
            raw / 'Gen_Z_Punya.xlsx',
            belanja if belanja.exists() else None,
            out_dir=EXPORT.parent
        )

    baru = {
        n: json.loads((EXPORT / f'{n}.json').read_text())
        for n in FILE_JSON + ['meta']
    }

    with open(EXPORT / 'product_catalog.jsonl', encoding='utf-8') as f:
        baru['product_catalog'] = [
            json.loads(baris)
            for baris in f
            if baris.strip()
        ]

    _DATA.clear()
    _DATA.update(baru)


def data(nama: str):
    if not _DATA:
        muat_ulang()

    if nama not in _DATA:
        raise HTTPException(
            503,
            detail='Data analisis belum tersedia. Jalankan pipeline atau POST /api/v1/ds/refresh.'
        )

    return _DATA[nama]


# ------------------------------------------------------------------------------------------------
# UTILITAS FILTER
# ------------------------------------------------------------------------------------------------

def cocok(teks: Optional[str], q: Optional[str]) -> bool:
    return not q or (
        teks is not None and q.lower() in str(teks).lower()
    )


def saring_produk(obj: dict, **syarat) -> dict:
    """Salin amplop JSON, lalu saring daftar `products` sesuai parameter. Field `count` = jumlah hasil."""
    hasil = deepcopy(obj)
    produk = hasil['products']

    for kolom, nilai in syarat.items():
        if nilai is None or kolom in ('q', 'limit', 'offset'):
            continue

        izin = {
            v.strip()
            for v in str(nilai).split(',')
        }

        produk = [
            p for p in produk
            if str(p.get(kolom)) in izin
        ]

    produk = [
        p for p in produk
        if cocok(p.get('name'), syarat.get('q'))
    ]

    hasil['count'] = len(produk)

    awal = syarat.get('offset') or 0

    hasil['products'] = (
        produk[awal: awal + syarat['limit']]
        if syarat.get('limit')
        else produk[awal:]
    )

    return hasil


# ------------------------------------------------------------------------------------------------
# STARTUP
# ------------------------------------------------------------------------------------------------

@app.on_event('startup')
def _startup():
    try:
        muat_ulang()
    except Exception:
        # API tetap hidup; endpoint akan mengembalikan 503 jika data tidak tersedia.
        _DATA.clear()


# ------------------------------------------------------------------------------------------------
# STATUS
# ------------------------------------------------------------------------------------------------

@app.get('/api/v1/ds/health', tags=['status'])
def health():
    """Cek layanan hidup + data sampai tanggal berapa."""
    if not _DATA:
        try:
            muat_ulang()
        except Exception:
            pass

    meta = _DATA.get('meta', {})

    return {
        'status': 'ok' if _DATA else 'no_data',
        'data_until': meta.get('data_until'),
        'generated_at': meta.get('generated_at'),
        'available': [
            n for n in _DATA
            if n != 'meta'
        ]
    }


@app.get('/api/v1/ds/meta', tags=['status'])
def meta():
    """Info pipeline: periode data, model terpilih, hasil cek konsistensi & kecocokan dengan rekap pemilik."""
    return data('meta')


# ------------------------------------------------------------------------------------------------
# ANALISIS
# ------------------------------------------------------------------------------------------------

@app.get('/api/v1/ds/top-selling-products', tags=['analisis'])
def top_selling_products(
    period: Optional[str] = Query(
        None,
        description='YYYY-MM; kosong = bulan terakhir; "all" = semua bulan'
    ),
    category: Optional[str] = Query(
        None,
        description='Kelompok produk, boleh dipisah koma'
    ),
    limit: int = Query(10, ge=1, le=10)
):
    """Q1 — Produk terlaris per bulan."""
    semua = data('top_selling_products')

    if period == 'all':
        return [
            saring_produk(x, category=category, limit=limit)
            for x in semua
        ]

    pilih = (
        semua[-1]
        if period is None
        else next(
            (x for x in semua if x['period'] == period),
            None
        )
    )

    if pilih is None:
        raise HTTPException(
            404,
            detail=f'Periode {period} tidak ada. Pilihan: {[x["period"] for x in semua]}'
        )

    return saring_produk(
        pilih,
        category=category,
        limit=limit
    )


@app.get('/api/v1/ds/sales-trend', tags=['analisis'])
def sales_trend():
    """Q2 — Tren omzet & unit per minggu, omzet per bulan + growth, hari teramai."""
    return data('sales_trend')


@app.get('/api/v1/ds/stock-movement', tags=['analisis'])
def stock_movement(
    movement_class: Optional[str] = Query(
        None,
        description='fast, medium, slow, dead (boleh dipisah koma)'
    ),
    category: Optional[str] = None,
    q: Optional[str] = Query(None, description='Cari nama obat'),
    limit: Optional[int] = Query(None, ge=1),
    offset: int = Query(0, ge=0)
):
    """Q3 — Kelas pergerakan tiap obat (clustering) + peluang laku 4 minggu ke depan (classification)."""
    return saring_produk(
        data('stock_movement'),
        movement_class=movement_class,
        category=category,
        q=q,
        limit=limit,
        offset=offset
    )


@app.get('/api/v1/ds/procurement-recommendation', tags=['prediksi'])
def procurement_recommendation(
    status: Optional[str] = Query(
        None,
        description='order_now, next_po, check_data (boleh dipisah koma)'
    ),
    category: Optional[str] = None,
    q: Optional[str] = None,
    limit: Optional[int] = Query(None, ge=1),
    offset: int = Query(0, ge=0)
):
    """Q4 — Rekomendasi SP: prediksi 4 minggu, perkiraan hari stok habis, jumlah pesan (+ stok pengaman), status."""
    return saring_produk(
        data('procurement_recommendation'),
        status=status,
        category=category,
        q=q,
        limit=limit,
        offset=offset
    )


# ------------------------------------------------------------------------------------------------
# UNTUK AI SERVICE
# ------------------------------------------------------------------------------------------------

@app.get('/api/v1/ds/business-summary', tags=['ai-service'])
def business_summary():
    """Ringkasan bisnis untuk konteks asisten AI: KPI bulanan, 10 produk teratas, temuan utama, aturan asisten."""
    return data('business_summary')


@app.get('/api/v1/ds/product-catalog', tags=['ai-service'])
def product_catalog(
    q: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = Query(50, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    """Katalog produk (1 dokumen per obat, kolom `text` siap di-embed untuk RAG)."""

    docs = [
        d for d in data('product_catalog')
        if cocok(d['name'], q)
        and (not category or d['category'] == category)
    ]

    # Bersihkan nilai NaN dan Infinity sebelum dikirim sebagai JSON.
    products = clean_value(
        docs[offset: offset + limit]
    )

    return {
        'analysis_type': 'product_catalog',
        'period': docs[0]['period'] if docs else None,
        'count': len(docs),
        'products': products,
        'data_source': 'operational'
    }


@app.get('/api/v1/ds/product-catalog/{product_id}', tags=['ai-service'])
def product_detail(product_id: str):
    """Satu dokumen katalog berdasarkan `id` (= nama_key)."""
    for d in data('product_catalog'):
        if d['id'] == product_id:
            return clean_value(d)

    raise HTTPException(
        404,
        detail=f'Produk dengan id "{product_id}" tidak ditemukan.'
    )


# ------------------------------------------------------------------------------------------------
# PEMBARUAN DATA
# ------------------------------------------------------------------------------------------------

def cek_kunci(x_api_key: Optional[str] = Header(None)):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(
            401,
            detail='X-API-Key salah atau tidak ada.'
        )


@app.post(
    '/api/v1/ds/refresh',
    tags=['admin'],
    dependencies=[Depends(cek_kunci)]
)
async def refresh(
    sales: UploadFile = File(
        ...,
        description='Excel penjualan & stok (format Gen_Z_Punya.xlsx)'
    ),
    belanja: Optional[UploadFile] = File(
        None,
        description='Excel belanja PBF (opsional)'
    )
):
    """Unggah Excel terbaru → seluruh pipeline (cleaning, model, ekspor) dijalankan ulang."""

    for f in [sales] + ([belanja] if belanja else []):
        if not f.filename.lower().endswith('.xlsx'):
            raise HTTPException(
                400,
                detail=f'File {f.filename} bukan .xlsx.'
            )

    with tempfile.TemporaryDirectory() as tmp:
        p_sales = Path(tmp) / 'sales.xlsx'
        p_sales.write_bytes(await sales.read())

        p_bel = None

        if belanja:
            p_bel = Path(tmp) / 'belanja.xlsx'
            p_bel.write_bytes(await belanja.read())

        try:
            hasil = pipeline.run(
                p_sales,
                p_bel,
                out_dir=EXPORT.parent
            )
        except Exception as e:
            raise HTTPException(
                422,
                detail=f'Format Excel tidak dikenali atau data tidak konsisten: {e}'
            )

    muat_ulang()

    m = hasil['meta']

    return {
        'status': 'ok',
        'data_until': m['data_until'],
        'forecast_model': m['forecast_model'],
        'products': m['products'],
        'consistency_checks_passed': all(
            m['consistency_checks'].values()
        )
    }
