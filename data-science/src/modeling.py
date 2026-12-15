"""Transformasi, feature engineering, split anti-kebocoran, dan pemodelan (bagian 6–9 notebook)."""
from __future__ import annotations

import re

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (f1_score, mean_absolute_error, mean_squared_error, precision_score, recall_score,
                             roc_auc_score, silhouette_score)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

H = 4            # horizon: 4 minggu (siklus SP & stock opname bulanan)
SEED = 42
T_AWAL = 3       # butuh minimal 4 minggu riwayat untuk lag1–lag4
STOK_PENGAMAN = 0.25
KELAS = ['fast', 'medium', 'slow', 'dead']


def slug(x) -> str:
    """'Topikal (krim/salep/gel)' -> 'topikal_krim_salep_gel'."""
    return re.sub(r'[^a-z0-9]+', '_', str(x).lower()).strip('_')


def akhir_minggu(tanggal: pd.Series) -> pd.Series:
    """Tanggal akhir minggu (Senin) untuk setiap tanggal."""
    return tanggal + pd.to_timedelta((0 - tanggal.dt.dayofweek) % 7, unit='D')


# ---------------------------------------------------------------------------
# 6. Transformasi: panel mingguan
# ---------------------------------------------------------------------------
def panel_mingguan(harian: pd.DataFrame) -> dict:
    h = harian.assign(minggu=akhir_minggu(harian['tanggal']))
    panel = h.pivot_table(index='nama_key', columns='minggu', values='terjual', aggfunc='sum', fill_value=0)
    # minggu pertama dibuang jika tidak lengkap (kurang dari 7 hari tercatat)
    if h.loc[h['minggu'] == panel.columns[0], 'tanggal'].nunique() < 7:
        panel = panel.iloc[:, 1:]
    minggu = panel.columns
    Y = panel.to_numpy(dtype=float)
    minggu_pertama = h.groupby('nama_key')['minggu'].min().reindex(panel.index)
    idx_pertama = np.searchsorted(minggu.values, minggu_pertama.values).clip(0, len(minggu) - 1)
    # harga yang BERLAKU di tiap minggu: harga terakhir yang tercatat sampai minggu itu (tanpa harga dari masa depan)
    harga_mg = (h.groupby(['nama_key', 'minggu'])['harga_tercatat'].last().unstack()
                .reindex(index=panel.index, columns=minggu).ffill(axis=1))
    harga_mg = harga_mg.fillna(harga_mg.median())
    return {'panel': panel, 'minggu': minggu, 'Y': Y, 'idx_pertama': idx_pertama,
            'harga': harga_mg.to_numpy(dtype=float)}


# ---------------------------------------------------------------------------
# 7. Feature engineering
# ---------------------------------------------------------------------------
def buat_data(pm: dict, produk: pd.DataFrame) -> dict:
    panel, minggu, Y, idx_pertama, harga = pm['panel'], pm['minggu'], pm['Y'], pm['idx_pertama'], pm['harga']
    BS = pd.get_dummies(produk.set_index('nama_key')['bentuk_sediaan'].reindex(panel.index).fillna('Lainnya').map(slug),
                        prefix='bs', dtype=int)

    def buat_fitur(t):
        """Fitur semua obat pada minggu potong t (hanya memakai kolom 0..t)."""
        hist = Y[:, :t + 1]
        ada = idx_pertama <= t
        umur = (t - idx_pertama + 1).clip(min=1)

        def ma(k):
            k_eff = np.minimum(k, umur)
            return np.array([hist[i, -k_eff[i]:].mean() for i in range(len(hist))])
        laku = hist > 0
        terakhir = np.where(laku.any(1), laku.shape[1] - 1 - np.argmax(laku[:, ::-1], axis=1), -1)
        df = pd.DataFrame({
            'nama_key': panel.index, 't': t, 'minggu': minggu[t],
            'lag1': hist[:, -1], 'lag2': hist[:, -2], 'lag3': hist[:, -3], 'lag4': hist[:, -4],
            'ma4': ma(4), 'ma8': ma(8), 'ma12': ma(12),
            'freq12': np.array([laku[i, -min(12, umur[i]):].mean() for i in range(len(hist))]),
            'minggu_sejak_laku': np.where(terakhir >= 0, t - terakhir, umur),
            'umur_minggu': umur,
            'rata_seumur': np.array([hist[i, idx_pertama[i]:].mean() if ada[i] else 0 for i in range(len(hist))]),
            'std4': hist[:, -4:].std(axis=1),
            'log_harga': np.log1p(harga[:, t]),
            'bulan_ke': minggu[t].month,
            'minggu_ke': t,
        })
        df = pd.concat([df, BS.reset_index(drop=True)], axis=1)
        df['target_unit'] = Y[:, t + 1:t + 1 + H].sum(1) if t + H < Y.shape[1] else np.nan
        return df[ada]

    fitur_mentah = ['log_harga', 'bulan_ke', 'minggu_ke'] + list(BS.columns)
    fitur_fe = ['lag1', 'lag2', 'lag3', 'lag4', 'ma4', 'ma8', 'ma12', 'std4', 'freq12',
                'minggu_sejak_laku', 'umur_minggu', 'rata_seumur'] + fitur_mentah
    data = pd.concat([buat_fitur(t) for t in range(T_AWAL, Y.shape[1])], ignore_index=True)
    data['target_laku'] = (data['target_unit'] > 0).astype(float).where(data['target_unit'].notna())
    assert all(re.fullmatch(r'[a-z0-9_]+', c) for c in data.columns), 'Nama kolom data model harus snake_case'
    return {'data': data, 'fitur_mentah': fitur_mentah, 'fitur_fe': fitur_fe, 'bs': BS}


# ---------------------------------------------------------------------------
# 8. Split train/test anti-kebocoran
# ---------------------------------------------------------------------------
def bagi_data(data: pd.DataFrame, n_minggu: int) -> dict:
    t_akhir_target = n_minggu - 1 - H
    t_test = list(range(t_akhir_target - 4, t_akhir_target + 1))
    t_train_max = t_test[0] - H
    train = data[(data['t'] <= t_train_max) & data['target_unit'].notna()].copy()
    test = data[data['t'].isin(t_test)].copy()
    prediksi = data[data['t'] == n_minggu - 1].copy()
    assert train['t'].max() + H <= t_test[0], 'Jendela target train tumpang tindih dengan test!'
    assert set(train['t']).isdisjoint(test['t'])
    return {'train': train, 'test': test, 'prediksi': prediksi, 't_test': t_test}


# ---------------------------------------------------------------------------
# 9.1 Forecasting
# ---------------------------------------------------------------------------
def skor_reg(y, p) -> dict:
    return {'MAE': mean_absolute_error(y, p), 'RMSE': mean_squared_error(y, p) ** 0.5,
            'WAPE (%)': np.abs(y - p).sum() / y.sum() * 100}


def rf_reg():
    return RandomForestRegressor(n_estimators=300, min_samples_leaf=5, n_jobs=-1, random_state=SEED)


def hgb_reg():
    return HistGradientBoostingRegressor(loss='poisson', max_iter=300, learning_rate=0.05,
                                         max_leaf_nodes=15, min_samples_leaf=40, random_state=SEED)


def bandingkan_forecast(train, test, fitur_mentah, fitur_fe) -> dict:
    y_test = test['target_unit'].values
    pred = {'Naive (minggu lalu x4)': test['lag1'] * H}
    for k in (4, 8, 12):
        pred[f'Moving Average {k} minggu'] = test[f'ma{k}'] * H
    models = {}
    for nama, buat in [('RandomForest', rf_reg), ('HistGB-Poisson', hgb_reg)]:
        for label, fitur in [('tanpa FE', fitur_mentah), ('dengan FE', fitur_fe)]:
            m = buat().fit(train[fitur], train['target_unit'])
            pred[f'{nama} ({label})'] = np.clip(m.predict(test[fitur]), 0, None)
            models[f'{nama} ({label})'] = (m, fitur)
    pred['Ensemble (RF dengan FE + MA 12)'] = (pred['RandomForest (dengan FE)'] + pred['Moving Average 12 minggu']) / 2
    banding = pd.DataFrame({k: skor_reg(y_test, np.asarray(p)) for k, p in pred.items()}).T.sort_values('WAPE (%)')
    return {'banding': banding, 'pred_test': pred, 'models': models, 'terbaik': banding.index[0]}


def prediksi_kebutuhan(fc: dict, data: pd.DataFrame, prediksi: pd.DataFrame) -> pd.DataFrame:
    """Prediksi unit 4 minggu ke depan dengan metode terbaik (model ML dilatih ulang dengan semua data berlabel)."""
    prediksi = prediksi.copy()
    terbaik = fc['terbaik']
    if terbaik.startswith('Moving Average'):
        k = int(terbaik.split()[2])
        prediksi['forecast_4w'] = prediksi[f'ma{k}'] * H
    elif terbaik.startswith('Naive'):
        prediksi['forecast_4w'] = prediksi['lag1'] * H
    else:
        berlabel = data[data['target_unit'].notna()]
        nama_dasar = 'RandomForest (dengan FE)' if terbaik.startswith('Ensemble') else terbaik
        m, fitur = fc['models'][nama_dasar]
        m.fit(berlabel[fitur], berlabel['target_unit'])
        prediksi['forecast_4w'] = np.clip(m.predict(prediksi[fitur]), 0, None)
        if terbaik.startswith('Ensemble'):
            prediksi['forecast_4w'] = (prediksi['forecast_4w'] + prediksi['ma12'] * H) / 2
    return prediksi


# ---------------------------------------------------------------------------
# 9.2 Classification
# ---------------------------------------------------------------------------
def skor_klas(y, prob, thr=0.5) -> dict:
    p = (prob >= thr).astype(int)
    return {'Precision': precision_score(y, p), 'Recall': recall_score(y, p), 'F1': f1_score(y, p),
            'ROC-AUC': roc_auc_score(y, prob) if len(np.unique(prob)) > 2 else np.nan}


def bandingkan_klasifikasi(train, test, fitur_fe) -> dict:
    yc_train, yc_test = train['target_laku'].values, test['target_laku'].values
    prob = {'Baseline (laku 4 minggu terakhir)': (test['ma4'] > 0).astype(float).values}
    models = {
        'Logistic Regression': make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, class_weight='balanced')),
        'RandomForest': RandomForestClassifier(n_estimators=300, min_samples_leaf=5, class_weight='balanced',
                                               n_jobs=-1, random_state=SEED),
    }
    for nama, m in models.items():
        m.fit(train[fitur_fe], yc_train)
        prob[nama] = m.predict_proba(test[fitur_fe])[:, 1]
    banding = pd.DataFrame({k: skor_klas(yc_test, p) for k, p in prob.items()}).T.sort_values('F1', ascending=False)
    return {'banding': banding, 'prob_test': prob, 'models': models, 'terbaik': banding.index[0]}


# ---------------------------------------------------------------------------
# 9.3 Clustering
# ---------------------------------------------------------------------------
def clustering(prediksi: pd.DataFrame, panel: pd.DataFrame, k: int = 4) -> dict:
    snap = prediksi.set_index('nama_key').copy()
    X = pd.DataFrame({
        'log_ma12': np.log1p(snap['ma12']),
        'freq12': snap['freq12'],
        'log_minggu_sejak_laku': np.log1p(snap['minggu_sejak_laku']),
        'log_total_unit': np.log1p(panel.loc[snap.index].sum(1)),
    })
    Xs = StandardScaler().fit_transform(X)
    pilih_k = []
    for kk in range(2, 8):
        km = KMeans(n_clusters=kk, n_init=20, random_state=SEED).fit(Xs)
        pilih_k.append({'k': kk, 'inertia': km.inertia_, 'silhouette': silhouette_score(Xs, km.labels_)})
    km = KMeans(n_clusters=k, n_init=20, random_state=SEED).fit(Xs)
    snap['cluster'] = km.labels_
    urut = snap.groupby('cluster')['ma12'].mean().sort_values(ascending=False).index
    snap['movement_class'] = snap['cluster'].map(dict(zip(urut, KELAS)))
    return {'snap': snap, 'pilih_k': pd.DataFrame(pilih_k)}


# ---------------------------------------------------------------------------
# Rekomendasi SP
# ---------------------------------------------------------------------------
def status_sp(r) -> str:
    if r.sisa_stok < 0:
        return 'check_data'          # stok tercatat negatif
    if r.forecast_4w < 0.5:
        return 'ok'
    if r.hari_cukup <= 7:
        return 'order_now'           # habis <= 7 hari
    if r.hari_cukup <= 28:
        return 'next_po'             # habis dalam 4 minggu -> masuk SP berikutnya
    return 'ok'


URUT_STATUS = {'order_now': 0, 'next_po': 1, 'check_data': 2, 'ok': 3}


def rekomendasi_sp(prediksi: pd.DataFrame, stok_now: pd.DataFrame, produk: pd.DataFrame) -> pd.DataFrame:
    rek = prediksi.set_index('nama_key')[['forecast_4w']].join(stok_now[['nama_obat', 'sisa_stok']], how='inner')
    rek['hari_cukup'] = np.where(rek['forecast_4w'] > 0, rek['sisa_stok'] / (rek['forecast_4w'] / 28), np.inf)
    rek['status'] = rek.apply(status_sp, axis=1)
    rek['recommended_order_qty'] = np.where(
        rek['status'].isin(['order_now', 'next_po']),
        np.ceil(rek['forecast_4w'] * (1 + STOK_PENGAMAN) - rek['sisa_stok'].clip(lower=0)).clip(lower=1), 0)
    rek['bentuk_sediaan'] = rek.index.map(produk.set_index('nama_key')['bentuk_sediaan'])
    return rek.sort_values(['status', 'forecast_4w'], key=lambda s: s.map(URUT_STATUS) if s.name == 'status' else -s)


# ---------------------------------------------------------------------------
# Semua langkah sekaligus
# ---------------------------------------------------------------------------
def jalankan(t: dict, stok_now: pd.DataFrame) -> dict:
    pm = panel_mingguan(t['harian'])
    fe = buat_data(pm, t['produk'])
    sp = bagi_data(fe['data'], pm['Y'].shape[1])
    fc = bandingkan_forecast(sp['train'], sp['test'], fe['fitur_mentah'], fe['fitur_fe'])
    kl = bandingkan_klasifikasi(sp['train'], sp['test'], fe['fitur_fe'])
    cl = clustering(sp['prediksi'], pm['panel'])

    # peluang laku 4 minggu ke depan: model klasifikasi terbaik dilatih ulang dengan semua data berlabel
    m_klas = kl['models'].get(kl['terbaik'], kl['models']['RandomForest'])
    berlabel = fe['data']['target_laku'].notna()
    m_klas.fit(fe['data'].loc[berlabel, fe['fitur_fe']], fe['data'].loc[berlabel, 'target_laku'])
    snap = cl['snap']
    snap['prob_laku_4w'] = m_klas.predict_proba(snap[fe['fitur_fe']])[:, 1]

    prediksi = prediksi_kebutuhan(fc, fe['data'], sp['prediksi'])
    rek = rekomendasi_sp(prediksi, stok_now, t['produk'])
    return {'pm': pm, 'fe': fe, 'split': sp, 'forecast': fc, 'klasifikasi': kl, 'cluster': cl,
            'snap': snap, 'prediksi': prediksi, 'rek': rek}
