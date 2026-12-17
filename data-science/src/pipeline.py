"""Pipeline end-to-end: Excel apotek -> data bersih -> model -> JSON untuk tim Full-stack & AI.

Pakai:
    python src/pipeline.py                                   # memakai data/raw/*.xlsx
    python src/pipeline.py --sales X.xlsx --belanja Y.xlsx   # file lain

Hasilnya sama dengan notebook `notebooks/ApotekSync_DS.ipynb` (dicek oleh tests/test_pipeline.py).
"""
from __future__ import annotations

import argparse
import json
import sys
import warnings
from datetime import datetime, timezone
from pathlib import Path

if __package__ in (None, ''):                      # dijalankan sebagai skrip: python src/pipeline.py
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    __package__ = 'src'

from . import cleaning, exports, modeling, validation   # noqa: E402

warnings.filterwarnings('ignore', category=FutureWarning)      # peringatan versi pandas, tidak memengaruhi hasil

ROOT = Path(__file__).resolve().parents[1]
CSV = {'harian': 'penjualan_harian', 'kas': 'rekap_kas_harian', 'stok_bulanan': 'stok_bulanan',
       'rekon': 'rekonsiliasi_stok', 'riwayat_harga': 'riwayat_harga', 'produk': 'produk_ringkasan',
       'kpi_bulanan': 'kpi_bulanan', 'pemetaan': 'pemetaan_nama_pbf', 'master_harga': 'master_harga',
       'pembelian': 'pembelian_pbf'}


def run(sales, belanja=None, out_dir=ROOT, strict: bool = True, simpan: bool = True) -> dict:
    """Menjalankan seluruh pipeline. `strict=True` menghentikan proses jika cek konsistensi gagal."""
    t = cleaning.bersihkan(sales, belanja)
    cek = validation.cek_konsistensi(t)
    if strict and not cek.all():
        raise ValueError('Data belum konsisten: ' + ', '.join(cek[~cek].index))
    pemilik = validation.cek_pemilik(t)
    stok_now = cleaning.stok_terkini(t['harian'], t['master_harga'])
    mr = modeling.jalankan(t, stok_now)
    ekspor = exports.buat_semua(t, stok_now, mr)

    fc, kl = mr['forecast'], mr['klasifikasi']
    meta = {
        'generated_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'data_from': t['harian']['tanggal'].min().strftime('%Y-%m-%d'),
        'data_until': t['harian']['tanggal'].max().strftime('%Y-%m-%d'),
        'monthly_sheets': t['bulan'],
        'products': int(t['produk'].shape[0]),
        'forecast_model': fc['terbaik'], 'forecast_wape_pct': round(float(fc['banding'].loc[fc['terbaik'], 'WAPE (%)']), 2),
        'classifier': kl['terbaik'], 'classifier_f1': round(float(kl['banding'].loc[kl['terbaik'], 'F1']), 3),
        'forecast_window': ekspor['procurement_recommendation']['forecast_window'],
        'consistency_checks': {k: bool(v) for k, v in cek.items()},
        'owner_check': {'days_matching': pemilik['hari_cocok'], 'days_total': pemilik['hari_total'],
                        'monthly_difference_rp': {k: (None if v != v else float(v))
                                                  for k, v in pemilik['omzet_bulanan']['selisih'].items()}},
        'data_source': 'operational',
    }
    hasil = {'tabel': t, 'cek': cek, 'pemilik': pemilik, 'stok_now': stok_now, 'model': mr, 'ekspor': ekspor, 'meta': meta}

    if simpan:
        out = Path(out_dir)
        proc = out / 'data' / 'processed'
        proc.mkdir(parents=True, exist_ok=True)
        for kunci, nama in CSV.items():
            if t.get(kunci) is not None:
                t[kunci].to_csv(proc / f'{nama}.csv', index=False)
        mr['split']['train'].to_csv(proc / 'model_train.csv', index=False)
        mr['split']['test'].to_csv(proc / 'model_test.csv', index=False)
        fc['banding'].round(3).to_csv(proc / 'perbandingan_model_forecast.csv')
        kl['banding'].round(3).to_csv(proc / 'perbandingan_model_klasifikasi.csv')
        exports.simpan(ekspor, out / 'exports')
        with open(out / 'exports' / 'meta.json', 'w') as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
    return hasil


def main():
    ap = argparse.ArgumentParser(description='Pipeline Data Science ApotekSync AI')
    ap.add_argument('--sales', default=ROOT / 'data' / 'raw' / 'Gen_Z_Punya.xlsx')
    ap.add_argument('--belanja', default=ROOT / 'data' / 'raw' / 'Belanja_Obat.xlsx')
    ap.add_argument('--out', default=ROOT)
    a = ap.parse_args()
    belanja = a.belanja if Path(a.belanja).exists() else None
    h = run(a.sales, belanja, a.out)
    m = h['meta']
    print(f"Data {m['data_from']} s.d. {m['data_until']} | {m['products']} obat | sheet: {', '.join(m['monthly_sheets'])}")
    print(f"Cek konsistensi: {sum(m['consistency_checks'].values())}/{len(m['consistency_checks'])} lulus | "
          f"cocok dengan rekap pemilik: {m['owner_check']['days_matching']}/{m['owner_check']['days_total']} hari")
    print(f"Forecast: {m['forecast_model']} (WAPE {m['forecast_wape_pct']}%) | Klasifikasi: {m['classifier']} (F1 {m['classifier_f1']})")
    print(f"Hasil disimpan di {Path(a.out) / 'data' / 'processed'} dan {Path(a.out) / 'exports'}")


if __name__ == '__main__':
    main()
