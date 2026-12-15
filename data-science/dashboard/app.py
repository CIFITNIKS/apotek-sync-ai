"""
Dasbor ApotekSync AI — Apotek Gen Z (Data Science, Tim A26-CS239)

Jalankan dari folder data-science:   streamlit run dashboard/app.py
Embed ke aplikasi web:               <iframe src="https://<nama-app>.streamlit.app/?embed=true" ...>

Semua angka dihitung oleh src/pipeline.py, yaitu aturan yang sama dengan notebook.
"""
from __future__ import annotations

import json
import sys
from io import BytesIO
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st
import warnings

warnings.filterwarnings('ignore', category=DeprecationWarning)
warnings.filterwarnings('ignore', category=FutureWarning)

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src import pipeline  # noqa: E402
from src.cleaning import BLN_ID, LABEL_SEDIAAN, rupiah  # noqa: E402
from src.exports import HARI  # noqa: E402

BIRU, ORANYE, HIJAU, KUNING, ABU = '#257de0', '#f47230', '#00b894', '#f2a600', '#9c9c9c'
WARNA_KELAS = {'fast': BIRU, 'medium': HIJAU, 'slow': KUNING, 'dead': ORANYE}
NAMA_KELAS = {'fast': 'Fast (cepat laku)', 'medium': 'Medium', 'slow': 'Slow (jarang)', 'dead': 'Dead (hampir tidak laku)'}
NAMA_STATUS = {'order_now': 'Pesan segera (habis ≤ 7 hari)', 'next_po': 'Masuk SP berikutnya (habis ≤ 4 minggu)',
               'check_data': 'Cek data (stok tercatat negatif)', 'ok': 'Aman'}
RAW_SALES = ROOT / 'data' / 'raw' / 'Gen_Z_Punya.xlsx'
RAW_BELANJA = ROOT / 'data' / 'raw' / 'Belanja_Obat.xlsx'

st.set_page_config(page_title='Dasbor ApotekSync AI', page_icon='💊', layout='wide')


def full(fn, *args, **kwargs):
    """Elemen selebar kontainer, kompatibel dengan Streamlit lama (use_container_width) & baru (width='stretch')."""
    try:
        return fn(*args, width='stretch', **kwargs)
    except TypeError:
        return fn(*args, use_container_width=True, **kwargs)


def gaya(fig: go.Figure, tinggi: int = 340) -> go.Figure:
    fig.update_layout(template='simple_white', height=tinggi, margin=dict(l=10, r=10, t=72, b=10),
                      title=dict(y=0.98, yanchor='top'),
                      font=dict(color='#191919'), legend=dict(orientation='h', y=1.01, x=0, xanchor='left', yanchor='bottom', title=None),
                      hoverlabel=dict(bgcolor='white'))
    fig.update_xaxes(showgrid=False, title=None)
    fig.update_yaxes(showgrid=True, gridcolor='#eeeeee', title=None)
    return fig


def tgl(ts) -> str:
    ts = pd.Timestamp(ts)
    return f'{ts.day} {BLN_ID[ts.month - 1]} {ts.year}'


def label_bulan(p: str) -> str:
    return f'{BLN_ID[int(p[5:]) - 1]} {p[:4]}'


@st.cache_data(show_spinner='Mengolah data… (±15 detik saat pertama dibuka)')
def muat(sales_bytes: bytes, belanja_bytes: bytes | None) -> dict:
    h = pipeline.run(BytesIO(sales_bytes), BytesIO(belanja_bytes) if belanja_bytes else None, strict=False, simpan=False)
    t, mr = h['tabel'], h['model']
    sm = h['model']['snap'].join(h['stok_now'][['nama_obat', 'sisa_stok', 'harga_jual', 'hari_sejak_terakhir_laku',
                                                 'nilai_stok', 'nilai_stok_modal']], how='left')
    sm['nama_obat'] = sm['nama_obat'].fillna(pd.Series(t['nama_tampil']))
    sm['bentuk_sediaan'] = sm.index.map(t['produk'].set_index('nama_key')['bentuk_sediaan'])
    return {
        'harian': t['harian'], 'kas': t['kas'], 'produk': t['produk'], 'kpi': t['kpi_bulanan'],
        'rekon': t['rekon'], 'riwayat_harga': t['riwayat_harga'], 'master': t['master_harga'],
        'pembelian': t['pembelian'], 'pergerakan': sm.reset_index(),
        'rek': mr['rek'].reset_index(), 'panel': mr['pm']['panel'], 'minggu': list(mr['pm']['minggu']),
        'banding_fc': mr['forecast']['banding'], 'banding_kl': mr['klasifikasi']['banding'],
        'cek': h['cek'], 'pemilik': h['pemilik'], 'meta': h['meta'], 'ekspor': h['ekspor'],
    }


# ============================================================== sidebar: sumber data & filter
st.sidebar.title('💊 ApotekSync AI')
st.sidebar.caption('Dasbor operasional Apotek Gen Z · Tim A26-CS239 (Data Science)')
with st.sidebar.expander('Perbarui data (unggah Excel)', expanded=False):
    up_sales = st.file_uploader('File penjualan & stok (format Gen_Z_Punya.xlsx)', type=['xlsx'])
    up_bel = st.file_uploader('File belanja PBF (opsional, format Belanja_Obat.xlsx)', type=['xlsx'])
    st.caption('Setelah diunggah, semua analisis dan model dihitung ulang otomatis.')

try:
    sales_bytes = up_sales.getvalue() if up_sales else RAW_SALES.read_bytes()
    bel_bytes = up_bel.getvalue() if up_bel else (RAW_BELANJA.read_bytes() if RAW_BELANJA.exists() else None)
    D = muat(sales_bytes, bel_bytes)
except Exception as e:  # format file tidak dikenali
    st.error(f'File tidak bisa diproses. Pastikan formatnya sama dengan file Excel apotek. Detail: {e}')
    st.stop()

meta = D['meta']
st.sidebar.success(f"Data {tgl(meta['data_from'])} – {tgl(meta['data_until'])} · {meta['products']} obat")
if not D['cek'].all():
    st.sidebar.warning('Ada aturan konsistensi yang belum lulus. Lihat tab "Kualitas Data".')

st.sidebar.subheader('Filter')
tmin, tmax = D['harian']['tanggal'].min().date(), D['harian']['tanggal'].max().date()
rentang = st.sidebar.date_input('Rentang tanggal (penjualan)', value=(tmin, tmax), min_value=tmin, max_value=tmax)
if not isinstance(rentang, (list, tuple)) or len(rentang) != 2:
    rentang = (tmin, tmax)
t0, t1 = pd.Timestamp(rentang[0]), pd.Timestamp(rentang[1])
kelompok = st.sidebar.multiselect('Kelompok produk', LABEL_SEDIAAN, default=[])
kelas_pilih = st.sidebar.multiselect('Kelas pergerakan', list(NAMA_KELAS), default=[],
                                     format_func=lambda k: NAMA_KELAS[k])
cari = st.sidebar.text_input('Cari obat', placeholder='mis. komix, paracetamol').strip().lower()


def saring_obat(df: pd.DataFrame, kolom_nama='nama_obat', kolom_kelompok='bentuk_sediaan') -> pd.DataFrame:
    if kelompok and kolom_kelompok in df:
        df = df[df[kolom_kelompok].isin(kelompok)]
    if cari:
        df = df[df[kolom_nama].str.lower().str.contains(cari, regex=False, na=False)]
    return df


harian = D['harian'][(D['harian']['tanggal'] >= t0) & (D['harian']['tanggal'] <= t1)]
harian_f = saring_obat(harian)
kas = D['kas'][(D['kas']['tanggal'] >= t0) & (D['kas']['tanggal'] <= t1)]
gerak = saring_obat(D['pergerakan'])
if kelas_pilih:
    gerak = gerak[gerak['movement_class'].isin(kelas_pilih)]
rek = saring_obat(D['rek'])

# ============================================================== header & KPI
st.title('Dasbor Operasional Apotek Gen Z')
st.caption(f"Periode dipilih: {tgl(t0)} – {tgl(t1)} · sumber: data primer apotek · "
           f"prediksi kebutuhan stok {tgl(meta['forecast_window']['start'])} – {tgl(meta['forecast_window']['end'])}")

omzet = kas['omzet_kotor'].sum()
pct_tidak = kas['tambahan'].sum() / omzet * 100 if omzet else 0
n_minggu = max(kas['tanggal'].dt.to_period('W').nunique(), 1)
dead = D['pergerakan'][D['pergerakan']['movement_class'] == 'dead']
k = st.columns(4)
k[0].metric('Omzet kas', rupiah(omzet), help='Total uang masuk (dirinci per obat + "Tambahan").')
k[1].metric('% omzet tidak dirinci', f'{pct_tidak:.1f}%', help='Penjualan yang tidak dicatat per obat. Target: mendekati 0%.')
k[2].metric('Unit terjual (dirinci)', f"{harian_f['terjual'].sum():,.0f}".replace(',', '.'))
k[3].metric('Rata-rata omzet / minggu', rupiah(omzet / n_minggu))
k = st.columns(4)
k[0].metric('Obat terjual', f"{harian_f.loc[harian_f['terjual'] > 0, 'nama_key'].nunique()}",
            help='Jumlah obat berbeda yang terjual di periode & filter terpilih.')
k[1].metric('Nilai stok obat "dead"', rupiah(dead['nilai_stok'].sum()),
            help=f'{len(dead)} obat yang hampir tidak pernah laku (hasil clustering), dihitung dengan harga jual.')
k[2].metric('Obat perlu dipesan segera', int((D['rek']['status'] == 'order_now').sum()),
            help='Stok diperkirakan habis ≤ 7 hari.')
k[3].metric('Obat stok negatif', int((D['rek']['status'] == 'check_data').sum()),
            help='Stok tercatat < 0. Perlu dicek saat stock opname.')

tab = st.tabs(['📈 Penjualan', '📦 Stok & Pergerakan', '🏷️ Harga & Margin', '🔮 Prediksi & SP', '✅ Kualitas Data'])

# ============================================================== 1. Penjualan
with tab[0]:
    c1, c2 = st.columns(2)
    with c1:
        bl = kas.groupby('periode')[['pemasukan_rinci', 'tambahan']].sum().reset_index()
        bl['bulan'] = bl['periode'].map(label_bulan)
        fig = go.Figure([go.Bar(x=bl['bulan'], y=bl['pemasukan_rinci'], name='Dirinci per obat', marker_color=BIRU),
                         go.Bar(x=bl['bulan'], y=bl['tambahan'], name='Tidak dirinci ("Tambahan")', marker_color=ORANYE)])
        fig.update_layout(barmode='stack', title='Omzet bulanan: dirinci vs tidak dirinci')
        fig.update_traces(hovertemplate='%{x}<br>%{y:,.0f}')
        full(st.plotly_chart, gaya(fig))
    with c2:
        mg = kas.set_index('tanggal')[['omzet_kotor', 'pemasukan_rinci']].resample('W-SUN').sum().reset_index()
        # hanya minggu yang lengkap di dalam rentang data (minggu terpotong membuat grafik anjlok)
        mulai_data, akhir_data = max(t0, D['kas']['tanggal'].min()), min(t1, D['kas']['tanggal'].max())
        mg = mg[(mg['tanggal'] - pd.Timedelta(days=6) >= mulai_data) & (mg['tanggal'] <= akhir_data)]
        fig = go.Figure([go.Scatter(x=mg['tanggal'], y=mg['omzet_kotor'], name='Omzet kas', line=dict(color=ORANYE, width=2)),
                         go.Scatter(x=mg['tanggal'], y=mg['pemasukan_rinci'], name='Dirinci per obat', line=dict(color=BIRU, width=2))])
        fig.update_layout(title='Tren omzet mingguan', hovermode='x unified')
        full(st.plotly_chart, gaya(fig))

    c1, c2 = st.columns(2)
    with c1:
        top = (harian_f.groupby('nama_obat').agg(unit=('terjual', 'sum'), omzet=('pemasukan_hitung', 'sum'))
               .sort_values('unit', ascending=False).head(10).iloc[::-1])
        fig = px.bar(top, x='unit', y=top.index, orientation='h', title='10 obat terlaris (unit)',
                     color_discrete_sequence=[BIRU], hover_data={'omzet': ':,.0f'})
        full(st.plotly_chart, gaya(fig, 380))
    with c2:
        kel = (harian.groupby('bentuk_sediaan')['pemasukan_hitung'].sum().sort_values().reset_index())
        fig = px.bar(kel, x='pemasukan_hitung', y='bentuk_sediaan', orientation='h', title='Omzet per kelompok produk',
                     color_discrete_sequence=[BIRU], labels={'pemasukan_hitung': 'Omzet'})
        full(st.plotly_chart, gaya(fig, 380))

    c1, c2 = st.columns(2)
    with c1:
        ph = kas.assign(hari=kas['tanggal'].dt.dayofweek).groupby('hari')['omzet_kotor'].mean().reindex(range(7))
        fig = px.bar(x=HARI, y=ph.values, title='Rata-rata omzet per hari',
                     color=[ORANYE if v == ph.max() else BIRU for v in ph.values], color_discrete_map='identity')
        full(st.plotly_chart, gaya(fig))
    with c2:
        st.markdown('**KPI bulanan**')
        kp = D['kpi'][D['kpi']['periode'].between(t0.strftime('%Y-%m'), t1.strftime('%Y-%m'))].copy()
        kp['periode'] = kp['periode'].map(label_bulan)
        full(st.dataframe, kp[['periode', 'unit_terjual', 'obat_terjual', 'omzet_kotor', 'omzet_bersih', 'persen_tidak_dirinci']],
             hide_index=True)

# ============================================================== 2. Stok & pergerakan
with tab[1]:
    st.caption('Kelas pergerakan dari clustering (KMeans) per tanggal data terakhir. Peluang laku dari model klasifikasi.')
    c1, c2 = st.columns([1, 1])
    with c1:
        rk = gerak.groupby('movement_class').agg(obat=('nama_key', 'size'), nilai_stok=('nilai_stok', 'sum')) \
                  .reindex(list(NAMA_KELAS)).fillna(0).reset_index()
        rk['kelas'] = rk['movement_class'].map(NAMA_KELAS)
        fig = px.bar(rk, x='nilai_stok', y='kelas', orientation='h', title='Nilai stok per kelas (harga jual)',
                     color='movement_class', color_discrete_map=WARNA_KELAS, hover_data={'obat': True, 'movement_class': False})
        fig.update_layout(showlegend=False)
        full(st.plotly_chart, gaya(fig, 300))
    with c2:
        fig = px.scatter(gerak, x='ma12', y='freq12', color='movement_class', color_discrete_map=WARNA_KELAS,
                         category_orders={'movement_class': list(NAMA_KELAS)},
                         hover_name='nama_obat', log_x=False, title='Sebaran obat: rata-rata unit/minggu vs frekuensi laku',
                         labels={'ma12': 'Unit per minggu (12 mg)', 'freq12': 'Frekuensi laku'})
        full(st.plotly_chart, gaya(fig, 300))
    tabel = gerak[['nama_obat', 'bentuk_sediaan', 'movement_class', 'sisa_stok', 'hari_sejak_terakhir_laku',
                   'prob_laku_4w', 'nilai_stok']].sort_values('nilai_stok', ascending=False)
    tabel['prob_laku_4w'] = (tabel['prob_laku_4w'] * 100).round(0)
    tabel = tabel.rename(columns={'nama_obat': 'Obat', 'bentuk_sediaan': 'Kelompok', 'movement_class': 'Kelas',
                                  'sisa_stok': 'Stok', 'hari_sejak_terakhir_laku': 'Hari sejak laku',
                                  'prob_laku_4w': 'Peluang laku 4 minggu (%)', 'nilai_stok': 'Nilai stok (Rp)'})
    full(st.dataframe, tabel, hide_index=True, height=320)

    st.subheader('Selisih stok antarbulan')
    st.caption('Stok akhir menurut catatan (stok awal + masuk − terjual) dibandingkan stok awal bulan berikutnya. '
               'Selisih yang kemungkinan hanya beda satuan dipisahkan.')
    rkn = saring_obat(D['rekon'][~D['rekon']['flag_beda_satuan']], kolom_kelompok='_')
    ring = rkn.groupby('periode').agg(obat_berselisih=('selisih_unit', lambda s: int((s != 0).sum())),
                                      rp_kurang=('selisih_rp', lambda s: -s[s < 0].sum())).reset_index()
    ring['bulan'] = 'Akhir ' + ring['periode'].map(label_bulan)
    c1, c2 = st.columns(2)
    with c1:
        fig = px.bar(ring, x='bulan', y='obat_berselisih', title='Obat berselisih per akhir bulan',
                     color_discrete_sequence=[ORANYE], hover_data={'rp_kurang': ':,.0f'})
        full(st.plotly_chart, gaya(fig, 300))
    with c2:
        kurang = rkn[rkn['selisih_unit'] < 0].sort_values('selisih_rp').head(15)
        full(st.dataframe, kurang[['periode', 'nama_obat', 'stok_akhir_hitung', 'stok_awal_bulan_berikut',
                                   'selisih_unit', 'selisih_rp']], hide_index=True, height=300)

# ============================================================== 3. Harga & margin
with tab[2]:
    batas = st.slider('Batas margin kebijakan (%) di atas modal + PPN', 0, 100, 30, 5)
    mh = saring_obat(D['master'].assign(bentuk_sediaan=D['master']['nama_key'].map(
        D['produk'].set_index('nama_key')['bentuk_sediaan']))).replace([np.inf, -np.inf], np.nan).dropna(subset=['margin_%'])
    c1, c2 = st.columns(2)
    with c1:
        fig = px.histogram(mh, x=mh['margin_%'].clip(-40, 150), nbins=38, title='Sebaran margin daftar harga',
                           color_discrete_sequence=[BIRU])
        fig.add_vline(x=batas, line_dash='dash', line_color=ORANYE, annotation_text=f'batas {batas}%')
        full(st.plotly_chart, gaya(fig, 320))
        st.metric(f'Obat bermargin < {batas}%', f"{(mh['margin_%'] < batas).sum()} dari {len(mh)}",
                  help='Margin negatif biasanya karena harga modal per box dibandingkan dengan harga jual per strip.')
    with c2:
        st.markdown(f'**Obat dengan margin di bawah {batas}%**')
        full(st.dataframe, mh[mh['margin_%'] < batas].sort_values('margin_%')[['nama_obat', 'modal_plus_ppn', 'harga_jual', 'margin_%']]
             .round(1), hide_index=True, height=360)

    st.subheader('Perubahan harga jual antarbulan')
    rh = saring_obat(D['riwayat_harga'], kolom_kelompok='_')
    pv = rh[rh['periode'] >= sorted(rh['periode'].unique())[min(1, rh['periode'].nunique() - 1)]] \
        .pivot_table(index='nama_obat', columns='periode', values='harga_jual', aggfunc='first')
    berubah = pv[pv.nunique(axis=1) > 1]
    per_bulan = (pv.diff(axis=1).iloc[:, 1:].fillna(0) != 0).sum()
    c1, c2 = st.columns(2)
    with c1:
        fig = px.bar(x=[label_bulan(p) for p in per_bulan.index], y=per_bulan.values,
                     title=f'Obat yang harganya diganti per bulan ({len(berubah)} obat)', color_discrete_sequence=[BIRU])
        full(st.plotly_chart, gaya(fig, 300))
    with c2:
        tampil = berubah.copy()
        tampil.columns = [label_bulan(c) for c in tampil.columns]
        full(st.dataframe, tampil, height=300)

# ============================================================== 4. Prediksi & SP
with tab[3]:
    fc_meta = D['ekspor']['procurement_recommendation']
    st.caption(f"Model: **{fc_meta['model']}** (WAPE {fc_meta['model_wape_pct']}% di data uji) · "
               f"periode prediksi {fc_meta['forecast_window']['start']} s.d. {fc_meta['forecast_window']['end']} · "
               f"jumlah pesan sudah termasuk stok pengaman {fc_meta['safety_stock_pct']}%")
    status_pilih = st.multiselect('Status', list(NAMA_STATUS), default=['order_now', 'next_po', 'check_data'],
                                  format_func=lambda s: NAMA_STATUS[s])
    r = rek[rek['status'].isin(status_pilih)] if status_pilih else rek
    c = st.columns(3)
    for i, s in enumerate(['order_now', 'next_po', 'check_data']):
        c[i].metric(NAMA_STATUS[s], int((rek['status'] == s).sum()))
    tabel = r[['nama_obat', 'bentuk_sediaan', 'sisa_stok', 'forecast_4w', 'hari_cukup', 'recommended_order_qty', 'status']].copy()
    tabel['hari_cukup'] = tabel['hari_cukup'].replace(np.inf, np.nan).clip(lower=0).round(1)
    tabel['forecast_4w'] = tabel['forecast_4w'].round(1)
    tabel['status'] = tabel['status'].map(NAMA_STATUS)
    tabel = tabel.rename(columns={'nama_obat': 'Obat', 'bentuk_sediaan': 'Kelompok', 'sisa_stok': 'Stok',
                                  'forecast_4w': 'Prediksi 4 minggu', 'hari_cukup': 'Perkiraan hari stok habis',
                                  'recommended_order_qty': 'Saran jumlah pesan', 'status': 'Status'})
    full(st.dataframe, tabel, hide_index=True, height=360)
    c1, c2 = st.columns(2)
    c1.download_button('⬇️ Unduh rekomendasi SP (CSV)', tabel.to_csv(index=False).encode(), 'rekomendasi_sp.csv', 'text/csv')
    c2.download_button('⬇️ Unduh JSON untuk backend', json.dumps(D['ekspor']['procurement_recommendation'], ensure_ascii=False,
                       indent=2, default=str).encode(), 'procurement_recommendation.json', 'application/json')

    st.subheader('Riwayat & prediksi per obat')
    pilihan = r.sort_values('forecast_4w', ascending=False)['nama_obat'].tolist() or D['rek']['nama_obat'].tolist()
    obat = st.selectbox('Pilih obat', pilihan)
    baris = D['rek'][D['rek']['nama_obat'] == obat].iloc[0]
    riwayat = D['panel'].loc[baris['nama_key']]
    depan = pd.date_range(pd.Timestamp(D['minggu'][-1]) + pd.DateOffset(days=7), periods=4, freq='7D')
    fig = go.Figure([go.Scatter(x=D['minggu'], y=riwayat.values, name='Aktual per minggu', mode='lines+markers',
                                line=dict(color=BIRU, width=2)),
                     go.Scatter(x=depan, y=[baris['forecast_4w'] / 4] * 4, name='Prediksi per minggu', mode='lines',
                                line=dict(color=ORANYE, width=3, dash='dash'))])
    fig.update_layout(title=f"{obat} · stok sekarang {baris['sisa_stok']:.0f}", hovermode='x unified')
    full(st.plotly_chart, gaya(fig, 320))

    with st.expander('Perbandingan model'):
        c1, c2 = st.columns(2)
        c1.markdown('**Forecasting (unit 4 minggu)**')
        full(c1.dataframe, D['banding_fc'].round(2))
        c2.markdown('**Klasifikasi (laku / tidak dalam 4 minggu)**')
        full(c2.dataframe, D['banding_kl'].round(3))

# ============================================================== 5. Kualitas data
with tab[4]:
    c1, c2 = st.columns(2)
    with c1:
        st.markdown('**Cek konsistensi penulisan & format**')
        full(st.dataframe, D['cek'].map({True: '✅ LULUS', False: '❌ GAGAL'}).rename('hasil').to_frame())
    with c2:
        st.markdown('**Cocok dengan hitungan pemilik**')
        pm_ = D['pemilik']
        st.metric('Hari cocok dengan "Total Pemasukan Harian"', f"{pm_['hari_cocok']} / {pm_['hari_total']}")
        ob = pm_['omzet_bulanan'].reset_index()
        ob['periode'] = ob['periode'].map(label_bulan)
        full(st.dataframe, ob, hide_index=True)
    st.markdown('**Unduh data bersih**')
    unduh = {'penjualan_harian.csv': D['harian'], 'rekap_kas_harian.csv': D['kas'], 'produk_ringkasan.csv': D['produk'],
             'kpi_bulanan.csv': D['kpi'], 'rekonsiliasi_stok.csv': D['rekon']}
    cols = st.columns(len(unduh))
    for col, (nama, df) in zip(cols, unduh.items()):
        col.download_button(nama, df.to_csv(index=False).encode(), nama, 'text/csv')
