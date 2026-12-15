"""Tes API. Jalankan dari folder data-science:  python -m pytest tests -q"""
from pathlib import Path

from fastapi.testclient import TestClient

from api.main import app

ROOT = Path(__file__).resolve().parents[1]
c = TestClient(app)


def test_health():
    r = c.get('/api/v1/ds/health').json()
    assert r['status'] == 'ok' and 'procurement_recommendation' in r['available']


def test_amplop_kontrak():
    for ep in ['top-selling-products', 'sales-trend', 'stock-movement', 'procurement-recommendation',
               'business-summary', 'product-catalog']:
        r = c.get(f'/api/v1/ds/{ep}')
        assert r.status_code == 200, ep
        j = r.json()
        assert {'analysis_type', 'period', 'data_source'} <= set(j), ep


def test_filter():
    r = c.get('/api/v1/ds/procurement-recommendation', params={'status': 'order_now'}).json()
    assert r['count'] > 0 and all(p['status'] == 'order_now' for p in r['products'])
    r = c.get('/api/v1/ds/stock-movement', params={'movement_class': 'fast,medium', 'limit': 5}).json()
    assert len(r['products']) == 5 and {p['movement_class'] for p in r['products']} <= {'fast', 'medium'}
    r = c.get('/api/v1/ds/product-catalog', params={'q': 'komix'}).json()
    assert r['count'] > 0 and all('komix' in p['name'].lower() for p in r['products'])


def test_error():
    assert c.get('/api/v1/ds/top-selling-products', params={'period': '1999-01'}).status_code == 404
    assert c.get('/api/v1/ds/product-catalog/tidak-ada').status_code == 404
    r = c.post('/api/v1/ds/refresh', files={'sales': ('data.csv', b'a,b', 'text/csv')})
    assert r.status_code == 400
