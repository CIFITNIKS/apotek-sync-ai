import logging
import re

from app.schemas.chat import ChatResponse
from app.services.intent_classifier import classify_intent, normalize_text
from app.services.ds_client import (
    get_business_summary,
    get_product_catalog,
    get_top_selling_products,
    get_sales_trend,
    get_stock_movement,
    get_procurement_recommendation,
)
from app.services.response_formatter import (
    format_business_summary,
    format_product_catalog,
    format_top_selling_products,
    format_sales_trend,
    format_stock_movement,
    format_procurement_recommendation,
)

logger = logging.getLogger(__name__)


# ============================================================
# EXPIRY QUESTION DETECTION
# ============================================================

def is_expiry_question(question: str) -> bool:
    """Mendeteksi pertanyaan terkait kedaluwarsa."""
    keywords = [
        r"\bkedaluwarsa\b",
        r"\bkadaluarsa\b",
        r"\bexpired\b",
        r"\bexpiry\b",
        r"\bexpiration\b",
    ]

    normalized = normalize_text(question)
    return any(re.search(keyword, normalized) for keyword in keywords)


# ============================================================
# PRODUCT CATALOG PARAMETER EXTRACTION
# ============================================================

def extract_product_query(question: str) -> str | None:
    """Ekstrak nama produk; permintaan katalog umum/kategori menghasilkan None."""
    normalized = normalize_text(question)
    normalized = re.sub(r"[?!.,;:]+$", "", normalized).strip()

    # Permintaan katalog umum bukan pencarian berdasarkan nama.
    generic_patterns = [
        r"\b(?:daftar|katalog)\s+(?:semua\s+)?(?:produk|obat)\b",
        r"\b(?:semua|seluruh)\s+(?:produk|obat)\b",
        r"\bproduk\s+(?:apa\s+saja|beserta\s+kategorinya)\b",
        r"\b(?:produk|obat)\s+yang\s+tersedia\b",
        r"\b(?:berapa|tampilkan)\s+(?:harga|daftar)\s+(?:obat|produk)\b",
    ]
    if any(re.search(pattern, normalized) for pattern in generic_patterns):
        return None

    # Jika kategori disebut tanpa nama produk, jangan jadikan kategori sebagai q.
    category_only_patterns = [
        r"^(?:tampilkan|lihat|cari|carikan|daftar|sebutkan)\s+"
        r"(?:semua\s+)?(?:produk|obat)\s+(?:kategori|jenis)\s+"
        r"(?:vitamin|suplemen|tablet(?:/kapsul)?|kapsul|sirup|suspensi|injeksi|tetes|"
        r"suppositoria|topikal|krim|salep|gel|alat kesehatan|cairan infus|lainnya)$",
        r"^(?:tampilkan|lihat|cari|carikan|daftar|sebutkan)\s+"
        r"(?:semua\s+)?(?:produk|obat)\s+"
        r"(?:vitamin|suplemen|tablet(?:/kapsul)?|kapsul|sirup|suspensi|injeksi|tetes|"
        r"suppositoria|topikal|krim|salep|gel)$",
    ]
    if any(re.search(pattern, normalized) for pattern in category_only_patterns):
        return None

    # Bentuk pencarian dengan kata kerja eksplisit.
    patterns = [
        r"\b(?:cari|carikan)\s+informasi\s+(?:produk|obat)\s+(.+)",
        r"\b(?:cari|carikan|tampilkan|lihat|cek|informasi|detail)\s+"
        r"(?:data\s+)?(?:produk|obat)\s+(?:bernama\s+)?(.+)",
        r"\b(?:cari|carikan)\s+(.+)",
        r"\b(?:informasi|detail)\s+(?:produk|obat)\s+(.+)",
        r"\b(?:produk|obat)\s+(?:bernama\s+)?(.+)",
    ]

    for pattern in patterns:
        match = re.search(pattern, normalized)
        if not match:
            continue

        query = match.group(1).strip(" \t\n\r?!.,;:")
        query = re.sub(r"\s+(?:kategori|jenis)\s+.+$", "", query).strip()
        query = re.sub(
            r"\s+(?:di apotek|yang tersedia|yang ada|di sini|beserta kategorinya)$",
            "",
            query,
        ).strip()

        if query in {
            "", "produk", "obat", "semua produk", "semua obat",
            "daftar produk", "daftar obat", "katalog produk", "katalog obat",
        }:
            return None

        return query or None

    return None


def extract_product_category(question: str) -> str | None:
    """
    Mengekstrak kategori produk berdasarkan kategori
    yang tersedia di dataset DS.
    """
    normalized = normalize_text(question)

    category_mapping = {
        "alat kesehatan": "Alat Kesehatan",
        "cairan infus": "Cairan Infus",
        "injeksi": "Injeksi",
        "lainnya": "Lainnya",
        "sirup": "Sirup/Suspensi",
        "suspensi": "Sirup/Suspensi",
        "suppositoria": "Suppositoria",
        "tablet": "Tablet/Kapsul",
        "kapsul": "Tablet/Kapsul",
        "tetes": "Tetes",
        "topikal": "Topikal (krim/salep/gel)",
        "krim": "Topikal (krim/salep/gel)",
        "salep": "Topikal (krim/salep/gel)",
        "gel": "Topikal (krim/salep/gel)",
        "vitamin": "Vitamin/Suplemen",
        "suplemen": "Vitamin/Suplemen",
    }

    # Prioritaskan frasa terpanjang, misalnya "alat kesehatan".
    for keyword in sorted(
        category_mapping,
        key=len,
        reverse=True
    ):
        if re.search(
            rf"\b{re.escape(keyword)}\b",
            normalized
        ):
            return category_mapping[keyword]

    return None


def extract_procurement_status(question: str) -> str | None:
    """Ekstrak status rekomendasi pengadaan yang diminta pengguna."""
    normalized = normalize_text(question)

    status_patterns = {
        "check_data": [
            r"\bperlu\s+(?:diperiksa|pemeriksaan|dicek|validasi)\b",
            r"\b(?:periksa|pemeriksaan|cek|validasi)\s+(?:data|produknya|produk)\b",
            r"\bcheck[ _-]?data\b",
            r"\bdata(?:nya)?\s+(?:bermasalah|tidak lengkap|perlu dicek)\b",
        ],
        "next_po": [
            r"\b(?:pembelian|pemesanan)\s+berikutnya\b",
            r"\bnext[ _-]?po\b",
            r"\bpesan\s+(?:nanti|berikutnya)\b",
        ],
        "order_now": [
            r"\bsegera\s+(?:pesan|dipesan|order)\b",
            r"\b(?:harus|perlu)\s+(?:segera\s+)?dipesan\b",
            r"\border[ _-]?now\b",
            r"\bpesan\s+sekarang\b",
        ],
    }

    for status, patterns in status_patterns.items():
        if any(re.search(pattern, normalized) for pattern in patterns):
            return status
    return None


# ============================================================
# STOCK MOVEMENT CLASS EXTRACTION
# ============================================================

def extract_movement_class(question: str) -> str | None:
    """Ekstrak kelas pergerakan stok dari variasi bahasa Indonesia."""
    normalized = normalize_text(question)

    patterns = {
        "dead": [
            r"\bdead[\s-]?stock\b", r"\bstok\s*mati\b",
            r"\btidak\s*bergerak\b", r"\btidak\s*ada\s*pergerakan\b",
            r"\btidak\s*mengalami\s*pergerakan\b",
            r"\btidak\s*terjadi\s*pergerakan\b",
            r"\btidak\s*terjual\b", r"\btidak\s*laku\b",
            r"\bobat\s*mati\b", r"\bpergerakan\s*nihil\b",
        ],
        "fast": [
            r"\bfast[\s-]?moving\b", r"\bfast[\s-]?stock\b",
            r"\bcepat\s*laku\b", r"\bcepat\s*terjual\b",
            r"\bpergerakan(?:nya)?\s*(?:stok(?:nya)?\s*)?cepat\b",
            r"\bperputaran(?:nya)?\s*(?:stok(?:nya)?\s*)?cepat\b",
            r"\bperputaran\s*stok\s*tinggi\b",
            r"\blaris\b", r"\bterlaris\b",
        ],
        "medium": [
            r"\bmedium[\s-]?moving\b", r"\bmedium[\s-]?stock\b",
            r"\bsedang\s*laku\b", r"\bcukup\s*laku\b",
            r"\bpergerakan(?:nya)?\s*(?:stok(?:nya)?\s*)?sedang\b",
            r"\bpergerakan(?:nya)?\s*(?:stok(?:nya)?\s*)?menengah\b",
            r"\bperputaran(?:nya)?\s*(?:stok(?:nya)?\s*)?sedang\b",
            r"\bperputaran(?:nya)?\s*(?:stok(?:nya)?\s*)?menengah\b",
        ],
        "slow": [
            r"\bslow[\s-]?moving\b", r"\bslow[\s-]?stock\b",
            r"\blambat\s*laku\b", r"\blambat\s*terjual\b",
            r"\bperputaran(?:nya)?\s*(?:stok(?:nya)?\s*)?lambat\b",
            r"\bperputaran\s*stok\s*(?:rendah|kecil)\b",
            r"\bpergerakan(?:nya)?\s*(?:stok(?:nya)?\s*)?(?:lambat|rendah)\b",
            r"\bbergerak\s*lambat\b", r"\bjarang\s*terjual\b",
            r"\bkurang\s*bergerak\b",
        ],
    }

    # Cek dead lebih dahulu agar frasa negatif tidak tertangkap kelas lain.
    for movement_class in ("dead", "fast", "medium", "slow"):
        if any(re.search(p, normalized) for p in patterns[movement_class]):
            return movement_class
    return None


def is_medical_advice_question(question: str) -> bool:
    """Deteksi permintaan saran medis yang bukan cakupan chatbot operasional."""
    normalized = normalize_text(question)
    patterns = [
        r"\bdosis\b", r"\bberapa\s+(?:mg|ml|tablet|kali)\b",
        r"\baturan\s*pakai\b", r"\bcara\s+minum\b",
        r"\bcara\s+mengonsumsi\b", r"\befek\s+samping\b",
        r"\binteraksi\s+obat\b", r"\bkontraindikasi\b",
        r"\bmenyembuhkan\b", r"\bmengobati\b",
        r"\bgejala\b", r"\bdiagnosis\b",
    ]
    return any(re.search(pattern, normalized) for pattern in patterns)


def detect_rule_based_intent(question: str) -> str | None:
    """
    Menangani frasa operasional yang eksplisit ketika confidence SVM rendah.
    Prioritas penting: kecepatan perputaran stok dibedakan dari volume terjual.
    """
    normalized = normalize_text(question)

    # Frasa yang secara eksplisit menanyakan kecepatan perputaran/pergerakan.
    movement_patterns = [
        r"\bpaling cepat terjual\b",
        r"\bcepat\s*laku\b",
        r"\bcepat\s*terjual\b",
        r"\b(?:obat|produk|stok|barang)\s+yang\s+cepat\s+laku\b",
        r"\b(?:obat|produk|stok|barang)\s+yang\s+(?:sedang|lambat)\s+laku\b",
        r"\bpergerakan(?:nya)?\s*(?:stok(?:nya)?\s*)?(?:cepat|sedang|lambat|menengah)\b",
        r"\bperputaran(?:nya)?\s*(?:stok(?:nya)?\s*)?(?:cepat|sedang|lambat|menengah)\b",
        r"\b(?:fast|medium|slow)[ -]?moving\b",
        r"\bdead[ -]?stock\b",
        r"\bstok mati\b",
        r"\btidak mengalami pergerakan\b",
        r"\bjarang terjual\b",
        r"\bperputaran stok rendah\b",
        r"\bkecepatan perputaran stok\b",
    ]
    if any(re.search(pattern, normalized) for pattern in movement_patterns):
        return "stock_movement"

    # "Produk terlaris kategori tablet" tetap merupakan pencarian produk terlaris.
    top_selling_patterns = [
        r"\bproduk\s+terlaris\b",
        r"\bobat\s+terlaris\b",
        r"\bpaling\s+laris\b",
        r"\bpenjualan\s+(?:tertinggi|terbanyak)\b",
        r"\bpaling banyak terjual\b",
        r"\bbest[ -]?seller\b",
    ]
    if any(re.search(pattern, normalized) for pattern in top_selling_patterns):
        return "top_selling_products"

    return None


def detect_small_talk(question: str) -> str | None:
    """Respons ramah untuk obrolan ringan tanpa mengarang data operasional."""
    raw = normalize_text(question)
    q = re.sub(r"[^a-z0-9\s?!.]", "", raw)

    domain_terms = (
        "produk", "obat", "penjualan", "omzet", "stok", "terlaris", "tren", "trend",
        "pengadaan", "restock", "restok", "katalog", "harga", "batch", "expired",
        "kedaluwarsa", "laporan", "rekomendasi", "pesan", "order", "paling laris",
    )
    if any(term in raw for term in domain_terms):
        return None

    greetings = [
        r"^(halo+|hai+|hi+|hey+|helo+|woy|yo)\b",
        r"^ass?alamualaikum\b",
        r"^selamat\s+(pagi|siang|sore|malam)\b",
        r"^(?:met\s+)?(pagi|siang|sore|malam)(?:[!. ]*)$",
    ]
    if any(re.search(p, q) for p in greetings):
        return (
            "Halo! Senang ngobrol denganmu. "
            "Kalau butuh, aku bisa bantu cek produk terlaris, tren penjualan, "
            "pergerakan stok, atau rekomendasi pengadaan."
        )

    if re.search(
        r"\b(?:apa kabar|bagaimana kabarnya|gimana kabarnya|kabar gimana|kabar bagaimana)\b",
        q,
    ):
        return (
            "Aku baik, terima kasih sudah tanya. "
            "Kamu mau cek data apotek apa hari ini?"
        )

    if re.search(r"\b(terima kasih|makasih|thanks|thank you|thx)\b", q):
        return "Sama-sama! Kalau ada yang mau dicek lagi, tinggal tanya ya."

    if re.search(
        r"\b(?:kamu|anda)\s+(?:siapa|apa|bot|robot|manusia|ai|asisten)\b"
        r"|\b(?:siapa|nama)\s+(?:kamu|anda)\b",
        q,
    ):
        return (
            "Aku asisten ApotekSync. Aku bisa ngobrol santai, "
            "dan kalau soal operasional aku jawab berdasarkan data apotek."
        )

    if re.search(
        r"\b(?:bisa|dapat)\s+(?:apa|bantu apa|ngapain)\b"
        r"|\b(?:fitur|kemampuan)\s+apa\b"
        r"|\bngapain\s+aja\b",
        q,
    ):
        return (
            "Aku bisa bantu lihat ringkasan bisnis, katalog produk, produk terlaris, "
            "tren penjualan, pergerakan stok, dan rekomendasi pengadaan. "
            "Coba tanya: \"Produk terlaris apa?\""
        )

    if re.search(
        r"\b(?:lagi|sedang)\s+(?:apa|ngapain|sibuk)\b"
        r"|\bsibuk\s+(?:tidak|ga|gak)\b"
        r"|\bngapain\s+(?:aja|sekarang)\b",
        q,
    ):
        return (
            "Aku lagi standby di sini, siap nemenin ngobrol dan bantu cek data apotek. "
            "Kamu lagi ngapain?"
        )

    if re.search(
        r"\b(?:ngobrol|temenin|temani|curhat|cerita|galau|gabut|bosen|bosan|"
        r"capek|lelah|pusing|hehe|haha|wkwk|mantap|keren)\b",
        q,
    ):
        return "Boleh banget ngobrol. Aku siap nemenin sambil bantu cek data apotek kalau kamu butuh."

    if re.search(r"\b(?:udah|sudah|belum)\s+makan\b|\bmakan\s+belum\b", q):
        return (
            "Aku asisten virtual, jadi belum makan hehe. "
            "Kamu sudah makan? Kalau butuh cek data apotek, aku siap bantu."
        )

    if re.fullmatch(r"(oke+|ok+|siap+|baik+|sip+|noted+)([!.\s]*)", q):
        return "Siap. Kalau mau, aku bisa bantu cek data penjualan atau stok."

    return None


def is_clearly_out_of_domain(question: str) -> bool:
    """
    Pertanyaan yang tidak memiliki kaitan dengan operasional apotek dan
    tidak dikenali SVM sebagai intent yang didukung diarahkan ke unsupported.
    Pertanyaan samar yang masih menyebut domain apotek tetap dapat diklarifikasi.
    """
    normalized = normalize_text(question)
    domain_terms = (
        "apotek", "obat", "produk", "penjualan", "omzet", "stok", "barang",
        "persediaan", "pengadaan", "restock", "restok", "pembelian",
        "katalog", "harga", "terjual", "laris", "fast moving",
        "medium moving", "slow moving", "dead stock", "pergerakan",
        "perputaran", "order", "pesan",
    )
    if any(term in normalized for term in domain_terms):
        return False

    return detect_small_talk(question) is None


# ============================================================
# CHAT PROCESSING
# ============================================================

async def process_chat(
    question: str,
    locale: str = "id-ID",
) -> ChatResponse:
    """
    Memproses pertanyaan pengguna melalui:

    1. Deteksi pertanyaan kedaluwarsa.
    2. Intent classification.
    3. Validasi ambiguitas.
    4. Ekstraksi parameter pertanyaan.
    5. Pengambilan data dari Data Science API.
    6. Penyusunan respons secara deterministik.
    """

    # --------------------------------------------------------
    # 0. VALIDATE QUESTION
    # --------------------------------------------------------

    if not question or not question.strip():
        return ChatResponse(
            status="clarification",
            intent="ambiguous",
            confidence=0.0,
            answer="Silakan masukkan pertanyaan terlebih dahulu.",
            data=None,
        )

    small_talk = detect_small_talk(question)
    if small_talk:
        return ChatResponse(
            status="success",
            intent="small_talk",
            confidence=1.0,
            answer=small_talk,
            data=None,
        )

    # --------------------------------------------------------
    # 1. HANDLE EXPIRY QUESTIONS
    # --------------------------------------------------------

    if is_expiry_question(question):
        return ChatResponse(
            status="not_implemented",
            intent="expiry_monitoring",
            confidence=1.0,
            answer=(
                "Data batch mendekati kedaluwarsa tersedia di aplikasi pada menu Stok, "
                "tab Batch. Buka halaman tersebut untuk melihat tanggal expired dan "
                "jumlah stok per batch. Asisten ini belum terhubung langsung ke data "
                "batch real-time, jadi cek menu tersebut untuk informasi terkini."
            ),
            data=None,
        )

    # --------------------------------------------------------
    # 1B. BLOCK MEDICAL ADVICE QUESTIONS
    # --------------------------------------------------------

    if is_medical_advice_question(question):
        return ChatResponse(
            status="unsupported",
            intent="unsupported",
            confidence=1.0,
            answer=(
                "Maaf, chatbot ini berfokus pada informasi operasional apotek "
                "seperti katalog produk, penjualan, pergerakan stok, dan "
                "rekomendasi pengadaan. Untuk dosis atau saran penggunaan obat, "
                "silakan konsultasikan dengan apoteker atau tenaga kesehatan."
            ),
            data=None,
        )

    # --------------------------------------------------------
    # 2. INTENT CLASSIFICATION
    # --------------------------------------------------------

    try:
        classification = classify_intent(question)

        intent = classification["intent"]
        confidence = classification["confidence"]

        # Aturan deterministik untuk frasa eksplisit; override juga melewati
        # ambang confidence SVM karena intent sudah ditentukan oleh pola bahasa.
        rule_intent = detect_rule_based_intent(question)
        rule_override = rule_intent is not None
        if rule_override:
            intent = rule_intent
        else:
            rule_override = False

    except Exception:
        logger.exception("Gagal menjalankan intent classifier.")

        return ChatResponse(
            status="error",
            intent="unknown",
            confidence=0.0,
            answer=(
                "Maaf, sistem klasifikasi pertanyaan "
                "sedang mengalami kendala."
            ),
            data=None,
            error_code="INTENT_CLASSIFIER_ERROR",
        )

    logger.info(
        "Intent: %s | Confidence: %.4f | Question: %s",
        intent,
        confidence,
        question,
    )

    # --------------------------------------------------------
    # 3. HANDLE UNSUPPORTED QUESTIONS
    # --------------------------------------------------------

    if intent == "unsupported" or (
        (intent == "ambiguous" or confidence <= 0.4)
        and is_clearly_out_of_domain(question)
    ):
        return ChatResponse(
            status="unsupported",
            intent="unsupported",
            confidence=confidence,
            answer=(
                "Aku bisa ngobrol santai, tapi untuk data aku fokus ke operasional apotek. "
                "Coba tanya soal produk terlaris, tren penjualan, stok bergerak, atau rekomendasi pengadaan."
            ),
            data=None,
        )

    # --------------------------------------------------------
    # 4. HANDLE AMBIGUOUS QUESTIONS
    # --------------------------------------------------------

    if (intent == "ambiguous" or confidence <= 0.4) and not rule_override:
        return ChatResponse(
            status="clarification",
            intent="ambiguous",
            confidence=confidence,
            answer=(
                "Aku belum yakin maksudmu. Coba spesifikkan sedikit, misalnya "
                "produk terlaris, tren penjualan, stok yang lambat bergerak, atau rekomendasi pengadaan."
            ),
            data=None,
        )

    # --------------------------------------------------------
    # 5. EXTRACT QUERY PARAMETERS
    # --------------------------------------------------------

    movement_class = None
    product_query = None
    product_category = None
    procurement_status = None

    if intent == "stock_movement":
        movement_class = extract_movement_class(question)

        logger.info(
            "Stock movement filter: %s",
            movement_class or "all",
        )

    elif intent == "product_catalog":
        product_query = extract_product_query(question)
        product_category = extract_product_category(question)

        logger.info(
            "Product catalog filter | query: %s | category: %s",
            product_query or "all",
            product_category or "all",
        )

    elif intent == "top_selling_products":
        product_category = extract_product_category(question)

        logger.info(
            "Top selling filter | category: %s",
            product_category or "all",
        )

    elif intent == "procurement_recommendation":
        product_category = extract_product_category(question)
        procurement_status = extract_procurement_status(question)

        logger.info(
            "Procurement filter | status: %s | category: %s",
            procurement_status or "all",
            product_category or "all",
        )

    # --------------------------------------------------------
    # 6. FETCH DATA FROM DATA SCIENCE API
    # --------------------------------------------------------

    try:
        if intent == "business_summary":
            context = await get_business_summary()

        elif intent == "product_catalog":
            context = await get_product_catalog(
                query=product_query,
                category=product_category,
                limit=10,
            )

        elif intent == "top_selling_products":
            context = await get_top_selling_products(
                category=product_category,
                limit=10,
            )

        elif intent == "sales_trend":
            context = await get_sales_trend()

        elif intent == "stock_movement":
            context = await get_stock_movement(
                movement_class=movement_class,
                limit=10,
            )

        elif intent == "procurement_recommendation":
            context = await get_procurement_recommendation(
                status=procurement_status,
                category=product_category,
                limit=10,
            )

        else:
            return ChatResponse(
                status="not_implemented",
                intent=intent,
                confidence=confidence,
                answer=(
                    "Fitur untuk jenis pertanyaan ini "
                    "belum tersedia."
                ),
                data=None,
            )

    except Exception:
        logger.exception(
            "Gagal mengambil data DS untuk intent: %s",
            intent,
        )

        return ChatResponse(
            status="error",
            intent=intent,
            confidence=confidence,
            answer=(
                "Maaf, data sedang tidak dapat diakses. "
                "Silakan coba kembali nanti."
            ),
            data=None,
            error_code="DS_API_ERROR",
        )

    # --------------------------------------------------------
    # 7. VALIDATE DS RESPONSE
    # --------------------------------------------------------

    if not isinstance(context, dict):
        logger.error(
            "Format respons DS tidak valid untuk intent: %s",
            intent,
        )

        return ChatResponse(
            status="error",
            intent=intent,
            confidence=confidence,
            answer=(
                "Maaf, format data yang diterima tidak valid."
            ),
            data=None,
            error_code="INVALID_DS_RESPONSE",
        )

    # --------------------------------------------------------
    # 8. FORMAT RESPONSE
    # --------------------------------------------------------

    try:
        if intent == "business_summary":
            answer = format_business_summary(context)

        elif intent == "product_catalog":
            answer = format_product_catalog(context)

        elif intent == "top_selling_products":
            answer = format_top_selling_products(context)

        elif intent == "sales_trend":
            answer = format_sales_trend(context, question=question)

        elif intent == "stock_movement":
            answer = format_stock_movement(context)

        elif intent == "procurement_recommendation":
            answer = format_procurement_recommendation(context)

        else:
            return ChatResponse(
                status="not_implemented",
                intent=intent,
                confidence=confidence,
                answer=(
                    "Fitur untuk jenis pertanyaan ini "
                    "belum tersedia."
                ),
                data=None,
            )

        # ----------------------------------------------------
        # 9. RETURN SUCCESS RESPONSE
        # ----------------------------------------------------

        return ChatResponse(
            status="success",
            intent=intent,
            confidence=confidence,
            answer=answer,
            data=context,
        )

    except Exception:
        logger.exception(
            "Gagal memformat respons untuk intent: %s",
            intent,
        )

        return ChatResponse(
            status="error",
            intent=intent,
            confidence=confidence,
            answer=(
                "Data berhasil diperoleh, tetapi "
                "gagal disusun menjadi jawaban."
            ),
            data=context,
            error_code="FORMATTER_ERROR",
        )
