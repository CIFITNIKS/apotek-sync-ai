"""Pemeriksaan konsistensi & ketepatan data (bagian 2.8 dan 3 notebook)."""
from __future__ import annotations

import re

import pandas as pd

from .cleaning import ATURAN_SEDIAAN, SATUAN_BAKU, norm, tanggal_awal


def cek_konsistensi(t: dict) -> pd.Series:
    """14 aturan penulisan & format. Mengembalikan Series {aturan: True/False}."""
    harian, kas, stok_bulanan = t['harian'], t['kas'], t['stok_bulanan']
    master, pembelian, produk = t['master_harga'], t['pembelian'], t['produk']
    nama = [harian['nama_obat'], master['nama_obat']]
    if pembelian is not None:
        nama.append(pembelian['nama_pesanan'])
    nama_s = pd.Series(pd.concat(nama).dropna().unique())
    cek = {}
    cek['Satuan hanya dari daftar baku'] = set(pd.concat([harian['satuan'], master['satuan']]).dropna()) <= set(SATUAN_BAKU.values())
    cek['Periode berformat YYYY-MM'] = bool(pd.concat([harian['periode'], kas['periode'], stok_bulanan['periode']])
                                            .str.fullmatch(r'\d{4}-\d{2}').all())
    cek['Tanggal bertipe datetime'] = all(pd.api.types.is_datetime64_any_dtype(d['tanggal']) for d in (harian, kas))
    cek['Nama tanpa spasi ganda/tepi'] = not nama_s.str.contains(r'\s{2,}|^\s|\s$').any()
    cek['Nama tanpa tanda #'] = not nama_s.str.contains('#').any()
    cek["Ukuran ditulis '60 ml' (bukan '60ml'/'60 ML')"] = not nama_s.str.contains(r'\d(?:mg|ml|gr|mcg)\b|\d\s(?:MG|ML|GR|MCG)\b').any()
    cek["Gram ditulis 'gr' (kecuali ukuran jarum Abocath)"] = not nama_s[~nama_s.str.contains('Abocath')].str.contains(r'\d\s*[gG](?![A-Za-z])').any()
    cek["Isi kemasan ditulis '(isi N)'"] = not nama_s.str.contains("'S", case=True).any()
    cek['Tidak ada nama HURUF BESAR SEMUA'] = not nama_s.str.match(r'^[^a-z]*[A-Z]{4,}[^a-z]*$').any()
    cek['1 nama_key = 1 nama_obat'] = bool((harian.groupby('nama_key')['nama_obat'].nunique() == 1).all())
    cek['1 nama_obat = 1 nama_key'] = bool((harian.groupby('nama_obat')['nama_key'].nunique() == 1).all())
    cek['Kode PBF huruf besar'] = True if pembelian is None else bool(pembelian['pbf'].str.isupper().all())
    cek['Bentuk sediaan dari daftar label'] = set(produk['bentuk_sediaan']) <= {l for l, _ in ATURAN_SEDIAAN} | {'Lainnya'}
    cek['Tidak ada angka negatif di kolom terjual'] = bool((harian['terjual'] >= 0).all())
    return pd.Series(cek, name='lulus')


def cek_pemilik(t: dict) -> dict:
    """Mencocokkan hasil olahan dengan angka yang dihitung pemilik di Excel."""
    raw, kas, harian = t['raw'], t['kas'], t['harian']
    omset_excel = {}
    for s in t['bulan']:
        df = raw[s]
        for i in df.index[df[0].map(norm) == 'omset perbulan']:
            nilai = pd.to_numeric(df.iloc[i, 1:], errors='coerce').dropna()
            if len(nilai):
                omset_excel[tanggal_awal(df).strftime('%Y-%m')] = nilai.iloc[0]
    cek1 = kas.groupby('periode')['omzet_bersih'].sum().to_frame('omzet_bersih_olahan')
    cek1['omset_perbulan_excel'] = cek1.index.map(omset_excel)
    cek1['selisih'] = cek1['omzet_bersih_olahan'] - cek1['omset_perbulan_excel']

    per_hari = harian.groupby('tanggal')['pemasukan'].sum()
    cek2 = kas.set_index('tanggal')[['pemasukan_rinci']].join(per_hari)
    cek2['beda'] = cek2['pemasukan_rinci'] - cek2['pemasukan']
    return {'omzet_bulanan': cek1, 'hari_cocok': int((cek2['beda'].abs() < 1).sum()), 'hari_total': len(cek2),
            'hari_beda': cek2[cek2['beda'].abs() >= 1]}


def kolom_snake_case(df: pd.DataFrame) -> bool:
    return all(re.fullmatch(r'[a-z0-9_%]+', str(c)) for c in df.columns)
