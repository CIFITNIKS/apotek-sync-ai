"""Tes pipeline Data Science. Jalankan dari folder data-science:  python -m pytest tests -q"""
import json
import re
from pathlib import Path

import pytest

from src import pipeline

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw'


@pytest.fixture(scope='module')
def hasil(tmp_path_factory):
    out = tmp_path_factory.mktemp('out')
    return pipeline.run(RAW / 'Gen_Z_Punya.xlsx', RAW / 'Belanja_Obat.xlsx', out_dir=out), out


def test_konsistensi_lulus(hasil):
    h, _ = hasil
    assert h['cek'].all(), list(h['cek'][~h['cek']].index)


def test_cocok_dengan_rekap_pemilik(hasil):
    h, _ = hasil
    selisih = h['pemilik']['omzet_bulanan']['selisih'].dropna()
    assert (selisih.abs() < 1).all()
    assert h['pemilik']['hari_cocok'] == h['pemilik']['hari_total']


def test_angka_kunci(hasil):
    h, _ = hasil
    assert h['meta']['products'] == 720
    assert h['meta']['forecast_model'] == 'Moving Average 12 minggu'
    assert abs(h['meta']['forecast_wape_pct'] - 78.11) < 0.05


def test_split_tanpa_kebocoran(hasil):
    h, _ = hasil
    sp = h['model']['split']
    assert sp['train']['t'].max() + 4 <= min(sp['t_test'])


def test_csv_snake_case(hasil):
    _, out = hasil
    for f in (out / 'data' / 'processed').glob('*.csv'):
        if f.name.startswith('perbandingan'):
            continue
        import pandas as pd
        kolom = pd.read_csv(f, nrows=1).columns
        assert all(re.fullmatch(r'[a-z0-9_%]+', c) for c in kolom), f.name


def test_json_sesuai_kontrak(hasil):
    _, out = hasil
    for f in (out / 'exports').glob('*.json'):
        if f.name == 'meta.json':
            continue
        obj = json.load(open(f))
        for item in (obj if isinstance(obj, list) else [obj]):
            assert {'analysis_type', 'period', 'data_source'} <= set(item), f.name
            assert item['data_source'] in ('operational', 'synthetic', 'public')
    for line in open(out / 'exports' / 'product_catalog.jsonl'):
        doc = json.loads(line)
        assert {'analysis_type', 'period', 'id', 'name', 'text', 'data_source'} <= set(doc)
