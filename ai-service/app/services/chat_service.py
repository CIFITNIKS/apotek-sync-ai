
import logging
import re

from app.schemas.chat import ChatResponse
from app.services.intent_classifier import classify_intent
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


def is_expiry_question(question: str) -> bool:
    """Mendeteksi pertanyaan terkait kedaluwarsa."""

    keywords = [
        r"\bkedaluwarsa\b",
        r"\bkadaluarsa\b",
        r"\bexpired\b",
        r"\bexpiry\b",
        r"\bexpiration\b",
    ]

    normalized = question.lower()

    return any(
        re.search(keyword, normalized)
        for keyword in keywords
    )


async def process_chat(
    question: str,
    locale: str = "id-ID",
) -> ChatResponse:
    """
    Memproses pertanyaan pengguna melalui:
    1. Intent classification
    2. Validasi ambiguitas pertanyaan
    3. Pengambilan data DS
    4. Penyusunan respons secara deterministik
    """

    # 0. Tangani pertanyaan kedaluwarsa yang belum didukung
    if is_expiry_question(question):
        return ChatResponse(
            status="not_implemented",
            intent="expiry_monitoring",
            confidence=1.0,
            answer=(
                "Maaf, data kedaluwarsa belum tersedia "
                "saat ini."
            ),
            data=None,
        )

    # 1. Klasifikasi pertanyaan
    try:
        classification = classify_intent(question)

        intent = classification["intent"]
        confidence = classification["confidence"]

    except Exception:
        logger.exception(
            "Gagal menjalankan intent classifier."
        )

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

    # 2. Tangani pertanyaan yang tidak didukung
    if intent == "unsupported":
        return ChatResponse(
            status="unsupported",
            intent=intent,
            confidence=confidence,
            answer=(
                "Maaf, saya belum dapat memahami atau "
                "menjawab pertanyaan tersebut. "
                "Silakan tanyakan informasi operasional apotek."
            ),
            data=None,
        )

    # 3. Tangani pertanyaan ambigu
    if intent == "ambiguous" or confidence <= 0.4:
        return ChatResponse(
            status="clarification",
            intent="ambiguous",
            confidence=confidence,
            answer=(
                "Pertanyaan Anda belum dapat diklasifikasikan "
                "dengan cukup yakin. Mohon perjelas informasi "
                "yang ingin diketahui, misalnya apakah Anda "
                "ingin melihat produk terlaris atau tren "
                "penjualan apotek."
            ),
            data=None,
        )

    # 4. Ambil data berdasarkan intent
    try:
        if intent == "business_summary":
            context = await get_business_summary()

        elif intent == "product_catalog":
            context = await get_product_catalog(limit=10)

        elif intent == "top_selling_products":
            context = await get_top_selling_products(limit=10)

        elif intent == "sales_trend":
            context = await get_sales_trend()

        elif intent == "stock_movement":
            context = await get_stock_movement(limit=10)

        elif intent == "procurement_recommendation":
            context = await get_procurement_recommendation(limit=10)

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

    # 5. Validasi respons DS
    if not isinstance(context, dict):
        logger.error(
            "Format respons DS tidak valid untuk intent: %s",
            intent,
        )

        return ChatResponse(
            status="error",
            intent=intent,
            confidence=confidence,
            answer="Maaf, format data yang diterima tidak valid.",
            data=None,
            error_code="INVALID_DS_RESPONSE",
        )

    # 6. Susun jawaban menggunakan Python Formatter
    try:
        if intent == "business_summary":
            answer = format_business_summary(context)

        elif intent == "product_catalog":
            answer = format_product_catalog(context)

        elif intent == "top_selling_products":
            answer = format_top_selling_products(context)

        elif intent == "sales_trend":
            answer = format_sales_trend(context)

        elif intent == "stock_movement":
            answer = format_stock_movement(context)

        elif intent == "procurement_recommendation":
            answer = format_procurement_recommendation(context)

        else:
            return ChatResponse(
                status="not_implemented",
                intent=intent,
                confidence=confidence,
                answer="Fitur untuk jenis pertanyaan ini belum tersedia.",
                data=None,
            )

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
