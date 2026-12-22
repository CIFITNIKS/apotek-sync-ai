
import logging
import os
import re
from difflib import get_close_matches
from functools import lru_cache
from pathlib import Path

import joblib
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# ============================================================
# CONFIGURATION
# ============================================================

INTENT_CLASSIFIER = os.getenv(
    "INTENT_CLASSIFIER",
    "svm",
).strip().lower()

SVM_CONFIDENCE_THRESHOLD = float(
    os.getenv("INTENT_SVM_CONFIDENCE_THRESHOLD", "0.55")
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]

SVM_MODEL_PATH = (
    PROJECT_ROOT
    / "experiments"
    / "intent_classification"
    / "artifacts"
    / "model_2_tfidf_svm_calibrated.joblib"
)

SUPPORTED_CLASSIFIERS = {"keyword", "svm"}

# ============================================================
# KEYWORD BASELINE
# ============================================================

INTENT_KEYWORDS = {
    "top_selling_products": [
        "produk terlaris",
        "obat terlaris",
        "paling laris",
        "paling laku",
        "penjualan tertinggi",
        "produk paling banyak terjual",
    ],
    "sales_trend": [
        "tren penjualan",
        "trend penjualan",
        "tren omzet",
        "tren omset",
        "perkembangan penjualan",
        "penjualan per bulan",
        "penjualan mingguan",
        "hari paling ramai",
    ],
    "stock_movement": [
        "pergerakan stok",
        "pergerakan obat",
        "lambat terjual",
        "tidak laku",
        "obat mati",
        "stok bergerak",
        "fast moving",
        "slow moving",
        "obat slow",
        "obat fast",
    ],
    "procurement_recommendation": [
        "rekomendasi pengadaan",
        "rekomendasi pembelian",
        "rekomendasi pemesanan",
        "perlu dipesan",
        "perlu segera dipesan",
        "segera dipesan",
        "harus segera dipesan",
        "obat yang perlu dipesan",
        "obat apa yang perlu",
        "harus dipesan",
        "perlu dibeli",
        "segera dibeli",
        "harus dibeli",
        "pesan ke pbf",
        "stok segera habis",
        "jumlah pemesanan",
        "perlu restock",
        "rekomendasi restock",
    ],
    "business_summary": [
        "ringkasan bisnis",
        "kondisi bisnis",
        "performa apotek",
        "kinerja apotek",
        "ringkasan apotek",
        "laporan bisnis",
        "kondisi penjualan",
    ],
    "product_catalog": [
        "informasi produk",
        "detail produk",
        "daftar obat",
        "katalog obat",
        "harga obat",
        "cari obat",
        "produk apa saja",
    ],
}

UNSUPPORTED_KEYWORDS = [
    "dosis obat",
    "dosis minum",
    "aturan minum",
    "diagnosis penyakit",
    "diagnosa penyakit",
    "obat untuk menyembuhkan",
    "resep obat",
    "rekomendasi terapi",
]

CHAT_WORD_ALIASES = {
    "yg": "yang",
    "dg": "dengan",
    "dgn": "dengan",
    "utk": "untuk",
    "brp": "berapa",
    "bln": "bulan",
    "thn": "tahun",
    "tdk": "tidak",
    "gak": "tidak",
    "ga": "tidak",
    "nggak": "tidak",
    "enggak": "tidak",
    "aja": "saja",
    "smua": "semua",
    "prduk": "produk",
    "prod": "produk",
    "obt": "obat",
    "terlariss": "terlaris",
    "lmbt": "lambat",
    "udh": "sudah",
    "udah": "sudah",
    "blm": "belum",
    "lg": "lagi",
    "skrg": "sekarang",
    "bgt": "banget",
    "gmn": "gimana",
    "parasetamol": "paracetamol",
    "paretamol": "paracetamol",
    "amoksisilin": "amoxicillin",
    "restok": "restock",
    "kadaluarsa": "kedaluwarsa",
    "expired": "kedaluwarsa",
    "expire": "kedaluwarsa",
}

TYPO_VOCABULARY = tuple(sorted({
    *re.findall(
        r"[a-z]+",
        " ".join(
            [
                keyword
                for keywords in INTENT_KEYWORDS.values()
                for keyword in keywords
            ]
            + UNSUPPORTED_KEYWORDS
            + [
                "apotek", "produk", "obat", "barang", "tersedia", "dijual",
                "harga", "jual", "beli", "dibeli", "dipesan", "pesan", "segera",
                "habis", "kekurangan", "persediaan", "bulanan", "mingguan",
                "bulan", "minggu", "tren", "omzet", "keuntungan", "laba",
                "penghasilan", "pendapatan", "laporan", "ringkasan", "bisnis",
                "kondisi", "performa", "kinerja", "vitamin", "suplemen",
                "tablet", "kapsul", "sirup", "suspensi", "injeksi", "cairan",
                "infus", "suppositoria", "tetes", "topikal", "krim", "salep",
                "gel", "alat", "kesehatan", "lainnya", "kategori", "jenis",
                "daftar", "katalog", "cari", "carikan", "tampilkan", "lihat",
                "detail", "informasi", "semua", "kedaluwarsa", "dosis", "minum",
                "aturan", "pakai", "diagnosis", "terapi", "resep", "penyakit",
                "gejala", "mengobati", "menyembuhkan", "paracetamol", "sanmol",
                "amoxicillin", "paramex", "paratusin", "alpara", "salbutamol",
                "imboost", "promag", "komix", "bodrex", "mixagrip", "gudang",
                "pengadaan", "pembelian", "pemesanan", "penjualan", "terjual",
                "laku", "laris", "terlaris", "paling", "banyak", "tertinggi",
                "terbanyak", "cepat", "lambat", "sedang", "menengah", "bergerak",
                "pergerakan", "perputaran", "probabilitas", "peluang", "prediksi",
                "rekomendasi", "analisis", "naik", "turun", "meningkat",
                "menurun", "dead", "stock",
            ],
        ),
    ),
    *CHAT_WORD_ALIASES.values(),
}))

TYPO_VOCABULARY_SET = frozenset(TYPO_VOCABULARY)


# ============================================================
# TEXT NORMALIZATION
# ============================================================

@lru_cache(maxsize=1024)
def _correct_token(token: str) -> str:
    if token in CHAT_WORD_ALIASES:
        return CHAT_WORD_ALIASES[token]

    if token.isdigit() or len(token) < 4 or token in TYPO_VOCABULARY_SET:
        return token

    match = get_close_matches(token, TYPO_VOCABULARY, n=1, cutoff=0.84)
    return match[0] if match else token


def normalize_text(text: str) -> str:
    """Normalisasi teks dan koreksi salah ketik/singkatan umum."""
    lowered = text.lower().strip()
    corrected = re.sub(
        r"[a-z0-9]+",
        lambda match: _correct_token(match.group(0)),
        lowered,
    )
    return re.sub(r"\s+", " ", corrected).strip()


def unsupported_result() -> dict:
    return {
        "intent": "unsupported",
        "confidence": 1.0,
        "parameters": {},
    }


def is_unsupported(question: str) -> bool:
    """Periksa pertanyaan yang berada di luar cakupan layanan."""
    normalized = normalize_text(question)

    return any(
        keyword in normalized
        for keyword in UNSUPPORTED_KEYWORDS
    )


# ============================================================
# KEYWORD CLASSIFIER
# ============================================================

def classify_intent_keyword(question: str) -> dict:
    """
    Baseline classifier berbasis pencocokan kata kunci.
    Dipertahankan untuk pembanding model SVM.
    """
    if not question or not question.strip():
        return unsupported_result()

    normalized = normalize_text(question)

    matched_intents = []

    for intent, keywords in INTENT_KEYWORDS.items():
        matches = [
            keyword
            for keyword in keywords
            if keyword in normalized
        ]

        if matches:
            matched_intents.append((intent, matches))

    if not matched_intents:
        return {
            "intent": "unsupported",
            "confidence": 0.0,
            "parameters": {},
        }

    matched_intents.sort(
        key=lambda item: len(item[1]),
        reverse=True,
    )

    best_intent, matched_keywords = matched_intents[0]

    confidence = min(
        0.60 + (0.15 * (len(matched_keywords) - 1)),
        0.95,
    )

    if (
        len(matched_intents) > 1
        and len(matched_intents[0][1])
        == len(matched_intents[1][1])
    ):
        confidence = 0.40

    return {
        "intent": best_intent,
        "confidence": round(confidence, 2),
        "parameters": {},
    }


# ============================================================
# SVM MODEL LOADER
# ============================================================

@lru_cache(maxsize=1)
def load_svm_model():
    """
    Memuat model TF-IDF + calibrated Linear SVM.
    Model hanya dimuat sekali selama proses berjalan.
    """
    if not SVM_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model SVM tidak ditemukan: {SVM_MODEL_PATH}"
        )

    model = joblib.load(SVM_MODEL_PATH)

    if not hasattr(model, "predict_proba"):
        raise TypeError(
            "Model SVM tidak menyediakan predict_proba()."
        )

    if not hasattr(model, "classes_"):
        raise TypeError(
            "Model SVM tidak memiliki atribut classes_."
        )

    logger.info(
        "SVM model berhasil dimuat dari: %s",
        SVM_MODEL_PATH,
    )

    return model


# ============================================================
# SVM CLASSIFIER
# ============================================================

def classify_intent_svm(question: str) -> dict:
    """
    Mengklasifikasikan pertanyaan menggunakan calibrated SVM.

    Confidence di bawah threshold menghasilkan intent ambiguous.
    """
    if not question or not question.strip():
        return unsupported_result()

    normalized = normalize_text(question)

    model = load_svm_model()

    probabilities = model.predict_proba([normalized])[0]

    best_index = int(probabilities.argmax())
    confidence = float(probabilities[best_index])
    predicted_intent = str(model.classes_[best_index])

    if confidence < SVM_CONFIDENCE_THRESHOLD:
        return {
            "intent": "ambiguous",
            "confidence": round(confidence, 4),
            "parameters": {},
        }

    return {
        "intent": predicted_intent,
        "confidence": round(confidence, 4),
        "parameters": {},
    }


# ============================================================
# CLASSIFIER DISPATCHER
# ============================================================

def classify_intent(question: str) -> dict:
    """
    Dispatcher classifier berdasarkan environment variable.

    keyword: baseline lama (default).
    svm: calibrated TF-IDF + Linear SVM.
    """
    if not question or not question.strip():
        return unsupported_result()

    # Pemeriksaan unsupported selalu dilakukan terlebih dahulu.
    if is_unsupported(question):
        return unsupported_result()

    if INTENT_CLASSIFIER == "keyword":
        return classify_intent_keyword(question)

    if INTENT_CLASSIFIER == "svm":
        return classify_intent_svm(question)

    raise ValueError(
        "INTENT_CLASSIFIER tidak valid. "
        "Gunakan 'keyword' atau 'svm'."
    )
