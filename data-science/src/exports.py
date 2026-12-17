"""Ekspor JSON sesuai kontrak data tim (bagian 10 notebook).

Semua file memakai amplop yang sama: `analysis_type`, `period`, isi data, dan `data_source`
("operational" = data primer apotek, "synthetic" = data dummy).
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

from .cleaning import BLN_ID, BULAN_PANJANG, rupiah
from .modeling import H, KELAS, STOK_PENGAMAN, akhir_minggu

HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
NAMA_KELAS_ID = {'fast': 'cepat laku', 'medium': 'cukup laku', 'slow': 'jarang laku', 'dead': 'hampir tidak pernah laku'}


def _tgl(ts) -> str:
    ts = pd.Timestamp(ts)
    return f'{ts.day} {BLN_ID[ts.month - 1]} {ts.year}'


def _json_default(x):
    return x.item() if hasattr(x, 'item') else str(x)


def top_selling_products(t: dict) -> list:
    harian, produk = t['harian'], t['produk']
    top = (harian.groupby(['periode', 'nama_key'])
           .agg(name=('nama_obat', 'first'), quantity_sold=('terjual', 'sum'), revenue=('pemasukan_hitung', 'sum'))
           .reset_index().sort_values(['periode', 'quantity_sold', 'revenue'], ascending=[True, False, False]))
    top = top[top['quantity_sold'] > 0].groupby('periode').head(10)
    bentuk = produk.set_index('nama_key')['bentuk_sediaan'].to_dict()
    return [{'analysis_type': 'top_selling_products', 'period': per,
             'products': [{'name': r.name, 'category': bentuk.get(r.nama_key), 'quantity_sold': int(r.quantity_sold),
                           'revenue': int(r.revenue)} for r in g.itertuples()],
             'data_source': 'operational'}
            for per, g in top.groupby('periode')]


def rata_omzet_per_hari(kas: pd.DataFrame) -> pd.Series:
    return kas.assign(hari=kas['tanggal'].dt.dayofweek).groupby('hari')['omzet_kotor'].mean()


def sales_trend(t: dict, minggu) -> dict:
    kas, harian = t['kas'], t['harian']
    trend = (kas.groupby(akhir_minggu(kas['tanggal']))['omzet_kotor'].sum().to_frame('revenue')
             .join(harian.groupby(akhir_minggu(harian['tanggal']))['terjual'].sum().rename('quantity_sold'))
             .reindex(minggu, fill_value=0))
    bulanan = kas.groupby('periode')['omzet_kotor'].sum().to_frame('revenue')
    bulanan['growth_pct'] = (bulanan['revenue'].pct_change() * 100).round(1)
    per_hari = rata_omzet_per_hari(kas)
    return {'analysis_type': 'sales_trend', 'period': f"{minggu[0].strftime('%Y-%m')}/{minggu[-1].strftime('%Y-%m')}",
            'granularity': 'weekly', 'week_ends_on': 'Monday',
            'points': [{'date': d.strftime('%Y-%m-%d'), 'revenue': int(r.revenue), 'quantity_sold': int(r.quantity_sold)}
                       for d, r in trend.iterrows()],
            'monthly': [{'period': p, 'revenue': int(r.revenue), 'growth_pct': None if pd.isna(r.growth_pct) else r.growth_pct}
                        for p, r in bulanan.iterrows()],
            'busiest_day': HARI[per_hari.idxmax()],
            'avg_revenue_by_day': {HARI[i]: int(v) for i, v in per_hari.items()},
            'data_source': 'operational'}


def gabung_pergerakan(t: dict, stok_now: pd.DataFrame, snap: pd.DataFrame) -> pd.DataFrame:
    sm = snap.join(stok_now[['nama_obat', 'sisa_stok', 'harga_jual', 'hari_sejak_terakhir_laku', 'nilai_stok']], how='left')
    sm['nama_obat'] = sm['nama_obat'].fillna(pd.Series(t['nama_tampil']))
    return sm


def stock_movement(t: dict, sm: pd.DataFrame, as_of, metode_klas: str) -> dict:
    bentuk = t['produk'].set_index('nama_key')['bentuk_sediaan'].to_dict()
    as_of = pd.Timestamp(as_of)
    return {'analysis_type': 'stock_movement', 'period': as_of.strftime('%Y-%m'), 'as_of': as_of.strftime('%Y-%m-%d'),
            'method': {'movement_class': 'KMeans k=4', 'prob_sold_next_4w': metode_klas},
            'summary': [{'movement_class': c, 'products': int((sm['movement_class'] == c).sum()),
                         'stock_value': int(sm.loc[sm['movement_class'] == c, 'nilai_stok'].sum())} for c in KELAS],
            'products': [{'name': r.nama_obat, 'category': bentuk.get(r.Index),
                          'current_stock': None if pd.isna(r.sisa_stok) else int(r.sisa_stok),
                          'days_since_last_sale': None if pd.isna(r.hari_sejak_terakhir_laku) else int(r.hari_sejak_terakhir_laku),
                          'movement_class': r.movement_class,
                          'prob_sold_next_4w': round(float(r.prob_laku_4w), 3)}
                         for r in sm.sort_values('prob_laku_4w', ascending=False).itertuples()],
            'data_source': 'operational'}


def procurement_recommendation(rek: pd.DataFrame, minggu, metode: str, wape: float) -> dict:
    mulai = pd.Timestamp(minggu[-1]) + pd.Timedelta(days=1)
    selesai = pd.Timestamp(minggu[-1]) + pd.Timedelta(days=7 * H)
    return {'analysis_type': 'procurement_recommendation', 'period': mulai.strftime('%Y-%m'),
            'forecast_window': {'start': mulai.strftime('%Y-%m-%d'), 'end': selesai.strftime('%Y-%m-%d')},
            'model': metode, 'model_wape_pct': round(float(wape), 1),
            'safety_stock_pct': int(STOK_PENGAMAN * 100),
            'products': [{'name': r.nama_obat, 'category': r.bentuk_sediaan, 'current_stock': int(r.sisa_stok),
                          'forecast_qty_4w': round(float(r.forecast_4w), 1),
                          'days_until_stockout': None if not np.isfinite(r.hari_cukup) else round(float(max(r.hari_cukup, 0)), 1),
                          'recommended_order_qty': int(r.recommended_order_qty), 'status': r.status}
                         for r in rek.itertuples() if r.status != 'ok'],
            'data_source': 'operational'}


def product_catalog(t: dict, sm: pd.DataFrame, rek: pd.DataFrame) -> list:
    produk, harian = t['produk'], t['harian']
    tgl_awal, tgl_akhir = harian['tanggal'].min(), harian['tanggal'].max()
    kelas = sm['movement_class'].to_dict()
    peluang = sm['prob_laku_4w'].to_dict()
    status = rek['status'].to_dict()
    docs = []
    for r in produk.itertuples():
        harga = 'belum tercatat' if pd.isna(r.harga_jual) else rupiah(r.harga_jual)
        teks = (f"{r.nama_obat} adalah produk kelompok {r.bentuk_sediaan} di Apotek Gen Z, dijual per {r.satuan or 'satuan'} "
                f"dengan harga {harga}. Total terjual {int(r.total_terjual)} unit sejak {_tgl(tgl_awal)}. "
                f"Status pergerakan per {_tgl(tgl_akhir)}: {NAMA_KELAS_ID.get(kelas.get(r.nama_key), 'tidak diketahui')}.")
        docs.append({'analysis_type': 'product_catalog', 'period': tgl_akhir.strftime('%Y-%m'),
                     'as_of': tgl_akhir.strftime('%Y-%m-%d'),
                     'id': r.nama_key, 'name': r.nama_obat, 'category': r.bentuk_sediaan, 'unit': r.satuan,
                     'price': None if pd.isna(r.harga_jual) else int(r.harga_jual),
                     'total_sold': int(r.total_terjual),
                     'stock_snapshot': None if pd.isna(r.stok_terakhir) else int(r.stok_terakhir),
                     'movement_class': kelas.get(r.nama_key),
                     'prob_sold_next_4w': None if r.nama_key not in peluang else round(float(peluang[r.nama_key]), 3),
                     'procurement_status': status.get(r.nama_key, 'ok'),
                     'text': teks, 'data_source': 'operational'})
    return docs


def business_summary(t: dict, sm: pd.DataFrame, rek: pd.DataFrame) -> dict:
    kas, kpi, produk = t['kas'], t['kpi_bulanan'], t['produk']
    puncak = kpi.loc[kpi['persen_tidak_dirinci'].idxmax(), 'periode']
    puncak_teks = f"{BULAN_PANJANG[int(puncak[5:]) - 1]} {puncak[:4]}"
    per_hari = rata_omzet_per_hari(kas)
    return {'analysis_type': 'business_summary', 'period': f"{kpi['periode'].min()}/{kpi['periode'].max()}",
            'kpi_monthly': kpi.round(1).to_dict(orient='records'),
            'top_products': [{'name': r.nama_obat, 'category': r.bentuk_sediaan, 'quantity_sold': int(r.total_terjual),
                              'revenue': int(r.total_omzet)} for r in produk.head(10).itertuples()],
            'key_findings': [
                f"{kas['tambahan'].sum() / kas['omzet_kotor'].sum() * 100:.1f}% omzet tidak dirinci per obat; puncaknya {puncak_teks}.",
                f"Hari paling ramai: {HARI[per_hari.idxmax()]}.",
                f"{(sm['movement_class'] == 'dead').sum()} obat hampir tidak pernah laku dan menahan "
                f"{rupiah(sm.loc[sm['movement_class'] == 'dead', 'nilai_stok'].sum())} nilai stok (harga jual).",
                f"{(rek['status'] == 'order_now').sum()} obat perlu dipesan segera dan "
                f"{(rek['status'] == 'next_po').sum()} obat masuk SP berikutnya.",
            ],
            'assistant_rules': ['Angka harus diambil dari data ini atau API backend; jika tidak ada, jawab "data belum tersedia".',
                                'Stok live diambil dari API backend, bukan dari stock_snapshot.',
                                'Kelompok produk bukan golongan obat; asisten tidak memberi saran dosis atau terapi.'],
            'data_source': 'operational'}


def buat_semua(t: dict, stok_now: pd.DataFrame, mr: dict) -> dict:
    minggu = mr['pm']['minggu']
    sm = gabung_pergerakan(t, stok_now, mr['snap'])
    fc = mr['forecast']
    return {
        'top_selling_products': top_selling_products(t),
        'sales_trend': sales_trend(t, minggu),
        'stock_movement': stock_movement(t, sm, t['harian']['tanggal'].max(), mr['klasifikasi']['terbaik']),
        'procurement_recommendation': procurement_recommendation(mr['rek'], minggu, fc['terbaik'],
                                                                 fc['banding'].loc[fc['terbaik'], 'WAPE (%)']),
        'business_summary': business_summary(t, sm, mr['rek']),
        'product_catalog': product_catalog(t, sm, mr['rek']),
    }


def simpan(ekspor: dict, folder) -> list[Path]:
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    tersimpan = []
    for nama, obj in ekspor.items():
        if nama == 'product_catalog':
            p = folder / 'product_catalog.jsonl'
            with open(p, 'w') as f:
                for doc in obj:
                    f.write(json.dumps(doc, ensure_ascii=False, default=_json_default) + '\n')
        else:
            p = folder / f'{nama}.json'
            with open(p, 'w') as f:
                json.dump(obj, f, ensure_ascii=False, indent=2, default=_json_default)
        tersimpan.append(p)
    return tersimpan
