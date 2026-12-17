"""Pembacaan & pembersihan Excel Apotek Gen Z.

Isi modul ini sama dengan bagian 1–2 notebook `notebooks/ApotekSync_DS.ipynb`, dikemas sebagai fungsi supaya
dipakai bersama oleh notebook, pipeline, dasbor, dan API. Aturan cleaning hanya ditulis di satu tempat.
"""
from __future__ import annotations

import re

import numpy as np
import pandas as pd

BLN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September',
                 'Oktober', 'November', 'Desember']


# ---------------------------------------------------------------------------
# Fungsi bantu umum
# ---------------------------------------------------------------------------
def norm(x) -> str:
    """Teks huruf kecil tanpa spasi berlebih (untuk mencocokkan judul kolom)."""
    return re.sub(r'\s+', ' ', str(x)).strip().lower()


def angka(seri):
    return pd.to_numeric(seri, errors='coerce')


def rupiah(x) -> str:
    return 'Rp' + f'{x:,.0f}'.replace(',', '.')


def tanggal_id(ts) -> str:
    ts = pd.Timestamp(ts)
    return f'{ts.day} {BULAN_PANJANG[ts.month - 1]} {ts.year}'


# ---------------------------------------------------------------------------
# Satuan baku
# ---------------------------------------------------------------------------
# 'papan' = 1 lembar blister, disamakan dengan 'strip'.
SATUAN_BAKU = {
    'papan': 'strip', 'strip': 'strip', 'strp': 'strip', 'stp': 'strip',
    'botol': 'botol', 'btl': 'botol', 'flacon': 'botol',
    'box': 'box', 'dos': 'box', 'dus': 'box',
    'pcs': 'pcs', 'biji': 'pcs',
    'sachet': 'sachet', 'sach': 'sachet',
    'amp': 'ampul', 'ampul': 'ampul',
    'supp': 'suppositoria', 'pot': 'pot', 'tube': 'tube', 'vial': 'vial', 'kolf': 'kolf',
    'tablet': 'tablet', 'amplop': 'amplop', 'lembar': 'lembar', 'roll': 'roll',
    'respul': 'respul', 'pasang': 'pasang', 'tulle': 'tulle', 'kaleng': 'kaleng',
}


def bersihkan_satuan(x):
    if pd.isna(x):
        return np.nan
    return SATUAN_BAKU.get(norm(x), np.nan)      # yang tidak dikenal (mis. 'x', 'ppn') -> kosong


# ---------------------------------------------------------------------------
# Penulisan nama obat baku
# Format: Huruf Kapital Tiap Kata · ukuran '500 mg' / '60 ml' / '15 gr' · singkatan tetap kapital (PCT, OBH, DHA)
#         · isi kemasan di belakang '(isi 100)' · tanpa spasi ganda / tanda '#'
# ---------------------------------------------------------------------------
SINGKATAN = {'PCT', 'DHA', 'RL', 'OBH', 'OBHC', 'ORS', 'DMP', 'PE', 'HCL', 'KCL', 'NACL', 'CTM', 'PSE', 'BP', 'SR',
             'XR', 'DS', 'MR', 'FC', 'HC', 'UV', 'SPF', 'NS', 'MPASI', 'ASI', 'PK', 'DPH', 'ABC', 'IPI', 'OD', 'EM',
             'OK', 'MRH', 'NV', 'HJ', 'PPS', 'AFI', 'LFX', 'URSA'}
BUKAN_SINGKATAN = {'tdk', 'dgn', 'yg'}
UKURAN = {'mg': 'mg', 'mcg': 'mcg', 'ml': 'ml', 'gr': 'gr', 'gram': 'gr', 'grm': 'gr', 'iu': 'IU', 'kg': 'kg',
          'cc': 'ml', 'cm': 'cm', 'm': 'm'}
SELALU_KECIL = {'mg', 'mcg', 'ml', 'gr'}
POLA_UKURAN = re.compile(r'(\d+(?:[.,]\d+)?)\s*(mcg|mg|ml|gram|grm|gr|iu|kg|cc|cm|m)(?![a-z])', re.I)
POLA_ISI = re.compile(r"\s*/?\s*(\d+(?:\s*[xX]\s*\d+)?)\s*['’`]\s*[sS](?:\s*[xX]\s*(\d+)(?:\s*['’`]\s*[sS])?|[xX])?(?![A-Za-z])")
VOKAL = set('aeiouy')


def rapikan_nama(nama):
    """Nama obat dengan penulisan baku (lihat format di atas)."""
    if not isinstance(nama, str):
        return nama
    s = re.sub(r'\s+', ' ', nama.replace('#', ' ')).strip()
    huruf = re.sub(r'[^A-Za-z]', '', s)
    semua_kapital = bool(huruf) and sum(c.isupper() for c in huruf) / len(huruf) > 0.6
    # di nama yang huruf besar-kecilnya campur, kata pendek yang sengaja ditulis kapital (mis. 'DPH') dianggap singkatan
    tetap_kapital = set() if semua_kapital else {w for w in re.findall(r'[A-Za-z]+', s) if w.isupper() and 2 <= len(w) <= 4}

    isi = []                                                    # isi kemasan: "/ 100'S", "25X4'S", "3'SX24"

    def ambil_isi(m):
        isi.append(re.sub(r'\s*[xX]\s*', 'x', m.group(1)) + (f'x{m.group(2)}' if m.group(2) else ''))
        return ' '
    s = POLA_ISI.sub(ambil_isi, s)
    s = re.sub(r'(?i)(\d\s*cm)x', r'\1 x', s)
    s = POLA_UKURAN.sub(lambda m: f'{m.group(1)} {UKURAN[m.group(2).lower()]}', s)   # 60ML -> 60 ml

    def kapital(m):
        w, st, i = m.group(0), m.string, m.start()
        sebelum = st[i - 1] if i > 0 else ' '
        if w.lower() in SELALU_KECIL:
            return w.lower()
        if w.lower() in UKURAN and sebelum == ' ' and i > 1 and st[i - 2].isdigit():
            return UKURAN[w.lower()]
        if w.upper() in SINGKATAN or w in tetap_kapital:
            return w.upper()
        if sebelum in "'’":
            return w.lower()                                   # Scott's
        if sebelum.isdigit() and len(w) <= 2:
            return w.lower()                                   # 2000an, 6s
        if 2 <= len(w) <= 4 and not (set(w.lower()) & VOKAL) and w.lower() not in BUKAN_SINGKATAN:
            return w.upper()                                   # singkatan tanpa vokal: FG, MBK
        return w[0].upper() + w[1:].lower()
    s = re.sub(r'[A-Za-z]+', kapital, s)

    s = re.sub(r'(\d)\s*[xX]\s*(\d)', r'\1x\2', s)             # 5 X 6 -> 5x6
    s = re.sub(r'\s[xX]\s', ' x ', s)                           # 5 cm X 1 m -> 5 cm x 1 m
    s = re.sub(r'(\d)\s+%', r'\1%', s)                          # 70 % -> 70%
    s = re.sub(r'@\s*', '@', s)
    s = re.sub(r'\s*/\s*', '/', s)
    s = re.sub(r'\(\s*\)', ' ', s)                              # kurung kosong
    s = re.sub(r'(\S)\(', r'\1 (', s)                           # Syr(Rama) -> Syr (Rama)
    if 'abocath' in s.lower():
        s = re.sub(r'(\d+)\s*[gG]\b', r'\1G', s)                # ukuran jarum: 20G (bukan gram)
    else:
        s = re.sub(r'(\d)\s*[gG](?![A-Za-z])', r'\1 gr', s)     # gram: '20 G' / '5g' -> '20 gr' / '5 gr'
    s = re.sub(r'\s+', ' ', s).strip(" /-,.'")
    if isi:
        s += f' (isi {isi[0]})'
    return s


def kunci_nama(nama) -> str:
    """Kunci untuk menyatukan nama obat yang sama: nama baku -> huruf kecil, tanpa tanda baca & label '(Infus)'."""
    s = rapikan_nama(str(nama)).lower()
    s = re.sub(r'\(infus\)', ' ', s)
    s = re.sub(r'[^a-z0-9%]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


# ---------------------------------------------------------------------------
# Label bentuk sediaan (kelompok produk, BUKAN golongan obat)
# ---------------------------------------------------------------------------
ATURAN_SEDIAAN = [
    ('Alat Kesehatan', ['abocath', 'spuit', 'spoit', 'dispo', 'syringe', 'infus set', 'kassa', 'kasa ', 'hansaplast',
                        'plester', 'masker', 'sarung tangan', 'handscoon', 'test', 'tes ', 'akurat', 'termometer',
                        'kapas', 'perban', 'verban', 'urine bag', 'kateter', 'alkohol', 'underpad', 'pispot',
                        'nebul', 'lancet', 'strip', 'compact', 'cek ', 'softouch', 'sensitif', 'kondom', 'sutra',
                        'durex', 'fiesta', 'hypafix', 'ultrafix', 'bisturi', 'catgut', 'lidi', 'elasto', 'elastis bandage',
                        'oxyflow', 'canula', 'mediban', 'medicrepe', 'tulle', 'termo one', 'h. plast']),
    ('Cairan Infus', ['infus', 'ringer', 'nacl', 'dextrose', 'biocombin', 'aminofluid', ' fl ', 'aquades', 'otsu', 'kaen']),
    ('Injeksi', [' inj', 'injeksi', ' amp', 'vial', 'ceftriaxone', 'cefotaxime', 'antrain']),
    ('Suppositoria', ['supp', 'suppo', 'rectal', 'borraginol', 'enema']),
    ('Tetes', ['tetes', 'drop', ' gtt', ' ed ', 'forumen', 'insto', 'rohto', 'eyefresh', 'cenfresh', 'cendo', 'visine', 'timol']),
    ('Topikal (krim/salep/gel)', [' cr ', ' cr', 'cream', 'krim', 'salep', 'zalf', ' gel', 'oint', 'lotion', 'balsem',
                                  'minyak', 'oil', 'powder', 'bedak', 'salonpas', 'fever', 'counterpain', 'spray', 'koyo',
                                  'bioplacenton', 'dermatix', 'fresh care', 'kayu putih', 'geliga', 'freshcare', ' gr',
                                  'tube', 'inhaler', 'serbuk', 'orabase', 'oral paste', 'rivanol', 'lactacyd', 'betadine',
                                  'selsun', 'ketomed', 'telon', 'callusol', 'dettol', 'mbk', 'plossa', ' inh ', 'cleanser']),
    ('Lainnya', ['combivent', 'oralit']),
    ('Sirup/Suspensi', ['syr', 'sirup', 'sirop', 'susp', 'elixir', ' ml', 'obh', 'tolak angin', 'cair', 'antangin', 'emulsion']),
    ('Vitamin/Suplemen', ['vit', 'multivit', 'blackmores', 'imboost', 'zinc', 'zink', 'calcium', 'kalsium', 'omega',
                          'suplemen', 'hemaviton', 'sangobion', 'promavit', 'caviplex', 'enervon', 'becom', 'neurobion',
                          'stimuno', 'folamil', 'madu', 'lacto b', 'vicee', 'om3heart', 'iremax', 'magic power',
                          'kuku bima', 'extra joss', 'susu', 'sakatonik', 'vibumin', 'calcifar', 'asam folat',
                          'folic acid', 'sim c']),
    ('Tablet/Kapsul', ['tab', 'kaps', 'caps', 'kapl', 'capl', ' mg', 'kaplet', ' pil', 'panadol', 'bodrex', 'mixagrip',
                       'rheumacyl', 'postinor', 'x4', 'paramex', 'procold', 'decolgen', 'neozep', 'alpara', 'scopma',
                       'oskadon', 'konidin', 'sanmol', 'biogesic', ' cap', ' kap', 'buscopan', 'vastigo', 'inza',
                       'neuralgin', 'laxing', 'strepsil', 'bromifar', 'norelut', 'tetra', 'mextril', 'promedex',
                       'ambeven', 'flucadex', 'stop cold', 'andalut', 'dipenhidramin', 'entrostop', 'rapet']),
]
LABEL_SEDIAAN = [l for l, _ in ATURAN_SEDIAAN if l != 'Lainnya'] + ['Lainnya']


def _pola(k):
    """Kata kunci yang diawali spasi harus berdiri sebagai kata utuh, mis. ' gr' cocok di 'herocin 50 gr' tapi tidak di 'grantusif'."""
    inti = re.escape(k.strip())
    kiri = r'(?<![a-z0-9])' if k.startswith(' ') else ''
    kanan = r'(?![a-z])' if k.endswith(' ') or k.startswith(' ') else ''
    return re.compile(kiri + inti + kanan)


POLA_SEDIAAN = [(label, [_pola(k) for k in kata]) for label, kata in ATURAN_SEDIAAN]


def label_sediaan(nama) -> str:
    s = f' {str(nama).lower()} '
    for label, pola in POLA_SEDIAAN:
        if any(p.search(s) for p in pola):
            return label
    return 'Lainnya'


# ---------------------------------------------------------------------------
# Membaca sheet bulanan
# ---------------------------------------------------------------------------
def posisi_terjual(df) -> list[int]:
    """Posisi kolom 'Terjual' (satu per tanggal) di baris header kedua."""
    if len(df) < 2:
        return []
    return [j for j, v in enumerate(df.iloc[1]) if norm(v) == 'terjual']


def cari_kolom(df, nama, terakhir=False):
    """Posisi kolom berdasarkan judul di baris header pertama (sebelum kolom tanggal)."""
    batas = posisi_terjual(df)[0]
    pos = [j for j in range(batas) if norm(df.iat[0, j]) == nama]
    if not pos:
        return None
    return pos[-1] if terakhir else pos[0]


def blok_obat(df):
    """Baris daftar obat: dari baris ke-3 sampai sebelum baris 'Tanggal Praktek Dokter'."""
    kol0 = df[0].map(norm)
    akhir = kol0[kol0.str.startswith('tanggal praktek')].index[0]
    blok = df.iloc[2:akhir]
    return blok[blok[0].notna()]


def tanggal_awal(df):
    """Tanggal kolom pertama yang valid, dikurangi urutannya -> tanggal hari ke-1 di sheet."""
    for k, j in enumerate(posisi_terjual(df)):
        v = df.iat[0, j]
        d = pd.to_datetime(v, dayfirst=True, errors='coerce') if isinstance(v, str) else pd.Timestamp(v)
        if pd.notna(d):
            return d.normalize() - pd.Timedelta(days=int(k))
    return None


def sheet_bulanan(raw: dict) -> list[str]:
    """Sheet penjualan bulanan yang berisi data, diurutkan menurut tanggal.

    Sheet dianggap bulanan jika punya kolom 'Terjual', baris 'Tanggal Praktek Dokter' dan 'Total Pemasukan Harian',
    dan ada pemasukan yang tercatat. Sheet kosong seperti 'Template' / 'Desember' otomatis dilewati.
    """
    hasil = []
    for s, df in raw.items():
        try:
            pos = posisi_terjual(df)
            if not pos or tanggal_awal(df) is None:
                continue
            kol0 = df[0].map(norm)
            if not kol0.str.startswith('tanggal praktek').any():
                continue
            r = kol0[kol0.str.startswith('total pemasukan harian')].index
            if len(r) == 0:
                continue
            total = pd.to_numeric(df.iloc[r[0], pos], errors='coerce').fillna(0).sum()
            if len(blok_obat(df)) > 0 and total > 0:
                hasil.append(s)
        except (IndexError, KeyError, ValueError, TypeError):
            continue
    return sorted(hasil, key=lambda s: tanggal_awal(raw[s]))


def baca_penjualan(df) -> pd.DataFrame:
    b = blok_obat(df)
    i_harga = cari_kolom(df, 'harga obat')
    i_sat = cari_kolom(df, 'satuan', terakhir=True)
    i_awal = cari_kolom(df, 'stok awal') or cari_kolom(df, 'jumlah stok satuan')
    t_cols = [cari_kolom(df, t) for t in ('t1', 't2', 't3', 't4')]
    restock = sum(angka(b[c]).fillna(0) for c in t_cols if c is not None) if any(t_cols) else 0

    awal = tanggal_awal(df)
    potongan = []
    for k, j in enumerate(posisi_terjual(df)):
        tgl = awal + pd.Timedelta(days=int(k))
        if tgl.month != awal.month:          # buang kolom di luar bulan (mis. '31/06/2026')
            continue
        potongan.append(pd.DataFrame({
            'tanggal': tgl, 'periode': awal.strftime('%Y-%m'),
            'nama_obat': b[0].astype(str).str.strip().values,
            'satuan': b[i_sat].map(bersihkan_satuan).values,
            'harga_jual': angka(b[i_harga]).values,
            'stok_awal_bulan': angka(b[i_awal]).values,
            'restock_bulan': np.broadcast_to(restock, len(b)) if np.ndim(restock) == 0 else np.asarray(restock),
            'terjual': angka(b[j]).values,
            'sisa_stok': angka(b[j + 1]).values,
            'pemasukan': angka(b[j + 2]).values,
        }))
    return pd.concat(potongan, ignore_index=True)


def baca_rekap(df) -> pd.DataFrame:
    kol0 = df[0].map(norm)
    r = kol0[kol0.str.startswith('total pemasukan harian')].index[0]
    awal = tanggal_awal(df)
    rows = []
    for k, j in enumerate(posisi_terjual(df)):
        tgl = awal + pd.Timedelta(days=int(k))
        if tgl.month != awal.month:
            continue
        rec = {'tanggal': tgl, 'periode': awal.strftime('%Y-%m'),
               'pemasukan_rinci': pd.to_numeric(df.iat[r, j], errors='coerce')}
        for i in range(r + 1, min(r + 8, len(df))):
            label = norm(df.iat[i, j])
            if label in ('pengeluaran', 'tambahan', 'tf', 'tunai'):
                rec[label] = pd.to_numeric(df.iat[i, j + 1], errors='coerce')
        rows.append(rec)
    return pd.DataFrame(rows)


def _cari_sheet(nama_sheet, *kandidat, awalan=None):
    for s in nama_sheet:
        if norm(s) in kandidat or (awalan and norm(s).startswith(awalan)):
            return s
    return None


# ---------------------------------------------------------------------------
# Pipeline cleaning lengkap
# ---------------------------------------------------------------------------
def bersihkan(sales_src, belanja_src=None) -> dict:
    """Membaca & membersihkan Excel apotek. `sales_src`/`belanja_src` boleh path atau file-like (hasil unggah).

    Mengembalikan dict berisi tabel bersih: harian, kas, stok_bulanan, rekon, riwayat_harga, master_harga,
    pembelian, pemetaan, produk, kpi_bulanan, serta raw, bulan, alias, nama_tampil.
    """
    xls = pd.ExcelFile(sales_src)
    raw = {s: pd.read_excel(xls, sheet_name=s, header=None) for s in xls.sheet_names}
    bulan = sheet_bulanan(raw)
    if not bulan:
        raise ValueError('Tidak ditemukan sheet penjualan bulanan yang berisi data.')

    # --- penjualan harian (format panjang)
    harian = pd.concat([baca_penjualan(raw[s]) for s in bulan], ignore_index=True)

    # --- menyatukan & membakukan nama
    harian['nama_key'] = harian['nama_obat'].map(kunci_nama)
    n = harian[['periode', 'nama_obat', 'nama_key']].drop_duplicates()
    n['kunci_dasar'] = n['nama_obat'].str.replace(r'\(.*?\)', ' ', regex=True).map(kunci_nama)
    aman = n.groupby(['kunci_dasar', 'periode'])['nama_key'].nunique().groupby(level=0).max()
    aman = set(aman[aman == 1].index)
    alias = {k: (d if d in aman else k) for k, d in zip(n['nama_key'], n['kunci_dasar'])}
    harian['nama_key'] = harian['nama_key'].map(alias)
    nama_tampil = harian.sort_values('tanggal').groupby('nama_key')['nama_obat'].last().map(rapikan_nama)
    harian['nama_obat'] = harian['nama_key'].map(nama_tampil)

    # --- data kosong, baris dobel, penanda
    harian[['terjual', 'pemasukan', 'restock_bulan']] = harian[['terjual', 'pemasukan', 'restock_bulan']].fillna(0)
    harian['harga_tercatat'] = harian['harga_jual']
    harian = harian.sort_values(['nama_key', 'tanggal'])
    harian['harga_jual'] = harian.groupby('nama_key')['harga_jual'].transform(lambda s: s.bfill().ffill())
    harian['satuan'] = harian.groupby('nama_key')['satuan'].transform(lambda s: s.bfill().ffill())
    harian = (harian.groupby(['tanggal', 'periode', 'nama_key'], as_index=False)
              .agg(nama_obat=('nama_obat', 'first'), satuan=('satuan', 'first'), harga_jual=('harga_jual', 'first'),
                   harga_tercatat=('harga_tercatat', 'first'), stok_awal_bulan=('stok_awal_bulan', 'sum'),
                   restock_bulan=('restock_bulan', 'sum'), terjual=('terjual', 'sum'), sisa_stok=('sisa_stok', 'sum'),
                   pemasukan=('pemasukan', 'sum')))
    harian['pemasukan_hitung'] = harian['terjual'] * harian['harga_jual']
    harian['flag_pemasukan_beda'] = (harian['pemasukan'] - harian['pemasukan_hitung']).abs() >= 1
    harian['flag_stok_negatif'] = harian['sisa_stok'] < 0

    # --- rekap kas
    kas = pd.concat([baca_rekap(raw[s]) for s in bulan], ignore_index=True)
    for c in ('pengeluaran', 'tambahan', 'tf', 'tunai'):
        if c not in kas:
            kas[c] = np.nan
    kas[['pemasukan_rinci', 'pengeluaran', 'tambahan']] = kas[['pemasukan_rinci', 'pengeluaran', 'tambahan']].fillna(0)
    kas['omzet_kotor'] = kas['pemasukan_rinci'] + kas['tambahan']
    kas['omzet_bersih'] = kas['omzet_kotor'] - kas['pengeluaran']
    kas = kas[kas['omzet_kotor'] > 0].reset_index(drop=True)
    kas = kas[['tanggal', 'periode', 'pemasukan_rinci', 'pengeluaran', 'tambahan', 'tf', 'tunai', 'omzet_kotor', 'omzet_bersih']]

    # --- stok bulanan
    stok_bulanan = (harian.sort_values('tanggal')
                    .groupby(['periode', 'nama_key'], as_index=False)
                    .agg(nama_obat=('nama_obat', 'first'), satuan=('satuan', 'first'), harga_jual=('harga_jual', 'first'),
                         stok_awal=('stok_awal_bulan', 'first'), restock=('restock_bulan', 'first'),
                         terjual=('terjual', 'sum'), stok_akhir=('sisa_stok', 'last'),
                         tanggal_akhir=('tanggal', 'max')))
    stok_bulanan = stok_bulanan.sort_values(['tanggal_akhir', 'nama_key']).drop(columns='tanggal_akhir').reset_index(drop=True)

    # --- rekonsiliasi stok & riwayat harga
    urut = sorted(stok_bulanan['periode'].unique())
    berikut = dict(zip(urut[:-1], urut[1:]))
    rekon = stok_bulanan.copy()
    rekon['stok_akhir_hitung'] = rekon['stok_awal'].fillna(0) + rekon['restock'].fillna(0) - rekon['terjual']
    rekon['periode_berikut'] = rekon['periode'].map(berikut)
    awal_berikut = stok_bulanan[['periode', 'nama_key', 'stok_awal']].rename(
        columns={'periode': 'periode_berikut', 'stok_awal': 'stok_awal_bulan_berikut'})
    rekon = rekon.merge(awal_berikut, on=['periode_berikut', 'nama_key'], how='inner').dropna(subset=['stok_awal_bulan_berikut'])
    rekon['selisih_unit'] = rekon['stok_awal_bulan_berikut'] - rekon['stok_akhir_hitung']
    rekon['selisih_rp'] = rekon['selisih_unit'] * rekon['harga_jual']
    a, b = rekon['stok_akhir_hitung'], rekon['stok_awal_bulan_berikut']
    rekon['flag_beda_satuan'] = (a > 0) & (b > 0) & ((a / b >= 5) | (b / a >= 5)) & (rekon['selisih_unit'].abs() >= 10)
    rekon = rekon[['periode', 'periode_berikut', 'nama_key', 'nama_obat', 'satuan', 'harga_jual', 'stok_awal', 'restock',
                   'terjual', 'stok_akhir_hitung', 'stok_awal_bulan_berikut', 'selisih_unit', 'selisih_rp', 'flag_beda_satuan']]
    riwayat_harga = (harian.groupby(['nama_key', 'periode'])
                     .agg(nama_obat=('nama_obat', 'first'), harga_jual=('harga_jual', 'first')).reset_index())

    # --- master harga (Price List + Stock)
    s_pl = _cari_sheet(raw, 'price list obat')
    s_st = _cari_sheet(raw, 'stock')
    master_harga = pd.DataFrame(columns=['nama_key', 'nama_obat', 'modal_plus_ppn', 'harga_margin_kebijakan', 'harga_jual',
                                         'satuan', 'harga_modal_satuan', 'isi_per_box', 'margin_%'])
    if s_pl and s_st:
        pl = pd.read_excel(xls, sheet_name=s_pl)
        st = pd.read_excel(xls, sheet_name=s_st)
        pl = pl.dropna(subset=['Nama Obat']).assign(nama_key=lambda d: d['Nama Obat'].map(kunci_nama).map(lambda k: alias.get(k, k)))
        st = st.dropna(subset=['Nama Obat']).assign(nama_key=lambda d: d['Nama Obat'].map(kunci_nama).map(lambda k: alias.get(k, k)))
        master_harga = (pl.rename(columns={'Nama Obat': 'nama_obat', 'ppn (11%)': 'modal_plus_ppn',
                                           'Margin (30% & 50%)': 'harga_margin_kebijakan', 'Harga Jual': 'harga_jual'})
                        [['nama_key', 'nama_obat', 'modal_plus_ppn', 'harga_margin_kebijakan', 'harga_jual']]
                        .merge(st[['nama_key', 'Satuan.1', 'Harga modal satuan', 'isi perbox']]
                               .rename(columns={'Satuan.1': 'satuan', 'Harga modal satuan': 'harga_modal_satuan',
                                                'isi perbox': 'isi_per_box'}), on='nama_key', how='left')
                        .drop_duplicates('nama_key'))
        for c in ['modal_plus_ppn', 'harga_margin_kebijakan', 'harga_jual', 'harga_modal_satuan', 'isi_per_box']:
            master_harga[c] = angka(master_harga[c])
        master_harga['satuan'] = master_harga['satuan'].map(bersihkan_satuan)
        master_harga['margin_%'] = (master_harga['harga_jual'] / master_harga['modal_plus_ppn'] - 1) * 100
        master_harga['nama_obat'] = master_harga['nama_key'].map(nama_tampil).fillna(master_harga['nama_obat'].map(rapikan_nama))

    # --- pesanan PBF & pemetaan nama (Belanja_Obat.xlsx, opsional)
    pembelian, pemetaan = _baca_belanja(belanja_src, alias, nama_tampil) if belanja_src is not None else (None, None)

    # --- ringkasan produk, label bentuk sediaan, KPI bulanan
    tgl_akhir = harian['tanggal'].max()
    akhir = harian.sort_values('tanggal').groupby('nama_key').tail(1).set_index('nama_key')
    produk = pd.DataFrame({
        'nama_obat': akhir['nama_obat'], 'satuan': akhir['satuan'], 'harga_jual': akhir['harga_jual'],
        'stok_terakhir': akhir['sisa_stok'], 'tanggal_terakhir': akhir['tanggal'],
        'masih_dijual': akhir['tanggal'] == tgl_akhir,
        'total_terjual': harian.groupby('nama_key')['terjual'].sum(),
        'total_omzet': harian.groupby('nama_key')['pemasukan_hitung'].sum(),
        'hari_terjual': harian.groupby('nama_key')['terjual'].apply(lambda s: int((s > 0).sum())),
    })
    produk['bentuk_sediaan'] = produk['nama_obat'].map(label_sediaan)
    produk['harga_modal_ppn'] = produk.index.map(master_harga.set_index('nama_key')['modal_plus_ppn'])
    produk['nilai_stok_jual'] = produk['stok_terakhir'].clip(lower=0) * produk['harga_jual']
    produk['nilai_stok_modal'] = produk['stok_terakhir'].clip(lower=0) * produk['harga_modal_ppn']
    produk.index.name = 'nama_key'
    produk = produk.sort_values('total_omzet', ascending=False).reset_index()
    harian['bentuk_sediaan'] = harian['nama_key'].map(produk.set_index('nama_key')['bentuk_sediaan'])

    kpi_bulanan = (harian.groupby('periode')
                   .agg(unit_terjual=('terjual', 'sum'), omzet_rinci_per_obat=('pemasukan_hitung', 'sum'),
                        obat_terjual=('nama_key', lambda s: s[harian.loc[s.index, 'terjual'] > 0].nunique()))
                   .join(kas.groupby('periode').agg(hari_buka=('tanggal', 'size'), tambahan=('tambahan', 'sum'),
                                                    omzet_kotor=('omzet_kotor', 'sum'), pengeluaran=('pengeluaran', 'sum'),
                                                    omzet_bersih=('omzet_bersih', 'sum'))))
    kpi_bulanan['persen_tidak_dirinci'] = (kpi_bulanan['tambahan'] / kpi_bulanan['omzet_kotor'] * 100).round(1)
    kpi_bulanan = kpi_bulanan.reset_index()

    return {'raw': raw, 'bulan': bulan, 'alias': alias, 'nama_tampil': nama_tampil,
            'harian': harian, 'kas': kas, 'stok_bulanan': stok_bulanan, 'rekon': rekon,
            'riwayat_harga': riwayat_harga, 'master_harga': master_harga, 'pembelian': pembelian,
            'pemetaan': pemetaan, 'produk': produk, 'kpi_bulanan': kpi_bulanan}


def _baca_belanja(belanja_src, alias, nama_tampil):
    xb = pd.ExcelFile(belanja_src)
    s_order = _cari_sheet(xb.sheet_names, awalan='orderan')
    pembelian = None
    if s_order:
        po = pd.read_excel(xb, sheet_name=s_order, header=0)
        po.columns = [norm(c) for c in po.columns]
        po = po.rename(columns={'pbf': 'pbf', 'nama pesanan': 'nama_pesanan', 'jumlah pesanan': 'jumlah_pesanan',
                                'jumlah barang': 'jumlah_satuan', 'harga pesanan': 'harga_pesanan',
                                'harga satuan': 'harga_modal_satuan', 'ppn 11%': 'harga_satuan_ppn',
                                'satuan/box': 'isi_per_box', 'harga jual': 'harga_jual'})
        po['pbf'] = po['pbf'].ffill()                       # nama PBF hanya ditulis di baris pertama tiap kelompok
        po = po.dropna(subset=['nama_pesanan'])
        po = po[po['nama_pesanan'].map(norm) != 'nama pesanan']
        pembelian = po[['pbf', 'nama_pesanan', 'jumlah_pesanan', 'jumlah_satuan', 'harga_pesanan', 'harga_modal_satuan',
                        'harga_satuan_ppn', 'isi_per_box', 'harga_jual']].copy()
        for c in ['jumlah_pesanan', 'jumlah_satuan', 'harga_pesanan', 'harga_modal_satuan', 'harga_satuan_ppn',
                  'isi_per_box', 'harga_jual']:
            pembelian[c] = angka(pembelian[c])
        pembelian = pembelian.dropna(subset=['jumlah_pesanan'])
        pembelian['pbf'] = pembelian['pbf'].astype(str).str.strip().str.upper()
        pembelian['nama_pesanan'] = pembelian['nama_pesanan'].astype(str).map(rapikan_nama)
        m = re.search(r'(\d{2})-(\d{2})-(\d{2})', s_order)           # tanggal dari nama sheet, mis. 'Orderan Fix (11-06-26)'
        pembelian['tanggal_pesan'] = pd.Timestamp(f'20{m.group(3)}-{m.group(2)}-{m.group(1)}') if m else pd.NaT
        pembelian['total_belanja'] = pembelian['jumlah_pesanan'] * pembelian['harga_pesanan']
        pembelian['margin_%'] = (pembelian['harga_jual'] / pembelian['harga_satuan_ppn'] - 1) * 100

    s_map = _cari_sheet(xb.sheet_names, 'tambahan stok dan jenis')
    pemetaan = None
    if s_map:
        tb = pd.read_excel(xb, sheet_name=s_map, header=None).iloc[1:]
        pemetaan = pd.DataFrame({'nama_obat_apotek': tb[0], 'sisa_stok_saat_order': angka(tb[1]),
                                 'nama_pesanan_pbf': tb[5], 'pbf': tb[6]}).dropna(subset=['nama_obat_apotek'])
        pemetaan = pemetaan[pemetaan['nama_obat_apotek'].map(norm) != 'nama obat']
        pemetaan['nama_key'] = pemetaan['nama_obat_apotek'].map(kunci_nama).map(lambda k: alias.get(k, k))
        pemetaan['nama_obat_apotek'] = pemetaan['nama_key'].map(nama_tampil).fillna(pemetaan['nama_obat_apotek'].map(rapikan_nama))
        pemetaan['nama_pesanan_pbf'] = pemetaan['nama_pesanan_pbf'].map(
            lambda x: rapikan_nama(x) if isinstance(x, str) and x.strip() else np.nan)
        pemetaan['pbf'] = pemetaan['pbf'].astype(str).str.strip().str.upper().replace({'NAN': np.nan})
        pemetaan = pemetaan.drop_duplicates('nama_key')[['nama_key', 'nama_obat_apotek', 'nama_pesanan_pbf', 'pbf',
                                                         'sisa_stok_saat_order']]
    return pembelian, pemetaan


# ---------------------------------------------------------------------------
# Kondisi stok per tanggal terakhir
# ---------------------------------------------------------------------------
def kelas_aturan(h) -> str:
    if pd.isna(h) or h > 90:
        return 'Tidak bergerak (>90 hari)'
    if h > 30:
        return 'Lambat (31–90 hari)'
    return 'Bergerak (≤30 hari)'


def stok_terkini(harian: pd.DataFrame, master_harga: pd.DataFrame) -> pd.DataFrame:
    """Stok tiap obat yang masih tercatat di tanggal terakhir + hari sejak terakhir laku + nilai stok."""
    as_of = harian['tanggal'].max()
    terakhir_laku = harian[harian['terjual'] > 0].groupby('nama_key')['tanggal'].max()
    s = harian[harian['tanggal'] == as_of].set_index('nama_key')[['nama_obat', 'sisa_stok', 'harga_jual']]
    s['hari_sejak_terakhir_laku'] = (as_of - terakhir_laku.reindex(s.index)).dt.days
    s['nilai_stok'] = s['sisa_stok'].clip(lower=0) * s['harga_jual']
    s['nilai_stok_modal'] = s['sisa_stok'].clip(lower=0) * s.index.map(master_harga.set_index('nama_key')['modal_plus_ppn'])
    s['pergerakan'] = s['hari_sejak_terakhir_laku'].map(kelas_aturan)
    return s
