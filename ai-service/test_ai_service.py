"""
Automated functional test runner for ApotekSync AI Service.

Run from the AI Service project root:
    python test_ai_service.py

Requirements:
- Run the Data Science API first (default: http://127.0.0.1:8001).
- Run this script from the directory that contains the `app` package.
- The script calls process_chat() directly; it does not require the AI Service
  HTTP server to be running.
"""

from __future__ import annotations

import asyncio
import csv
import json
import logging
import os
import sys
import traceback
from datetime import datetime
from pathlib import Path
from typing import Any

# Ensure imports work when this file is run from the AI Service root.
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

try:
    from app.services.chat_service import process_chat
except Exception as exc:
    print("Gagal mengimpor process_chat dari app.services.chat_service.")
    print("Pastikan test_ai_service.py berada di root folder AI Service.")
    print(f"Detail: {exc}")
    raise


# Keep console output readable; application loggers can still emit warnings/errors.
logging.basicConfig(
    level=logging.WARNING,
    format="%(levelname)s: %(message)s",
)

OUTPUT_FILE = PROJECT_ROOT / "ai_service_test_report.csv"

# Each case has:
# id, group, question, expected_intent, expected_status, validation
# expected_status may be a string or a tuple of acceptable statuses.
TEST_CASES: list[dict[str, Any]] = []


def add(group: str, question: str, intent: str | None = None,
        status: str | tuple[str, ...] | None = None,
        validation: str = "response") -> None:
    TEST_CASES.append({
        "id": len(TEST_CASES) + 1,
        "group": group,
        "question": question,
        "expected_intent": intent or "",
        "expected_status": status or "",
        "validation": validation,
    })


# ---------------------------------------------------------------------------
# 1. Product catalog (18)
# ---------------------------------------------------------------------------
G = "Katalog produk"
for q, validation in [
    ("Tampilkan daftar produk obat di apotek.", "catalog_nonempty"),
    ("Berapa harga obat yang tersedia di apotek?", "catalog_nonempty"),
    ("Cari informasi produk Paracetamol.", "catalog_name:paracetamol"),
    ("Produk apa saja yang termasuk kategori vitamin?", "catalog_category:Vitamin/Suplemen"),
    ("Tampilkan katalog obat beserta kategorinya.", "catalog_nonempty"),
    ("Cari produk Amoxicillin.", "catalog_name:amoxicillin"),
    ("Tampilkan produk kategori tablet.", "catalog_category:Tablet/Kapsul"),
    ("Tampilkan produk kategori sirup.", "catalog_category:Sirup/Suspensi"),
    ("Tampilkan produk kategori injeksi.", "catalog_category:Injeksi"),
    ("Tampilkan produk kategori alat kesehatan.", "catalog_category:Alat Kesehatan"),
    ("Tampilkan produk kategori cairan infus.", "catalog_category:Cairan Infus"),
    ("Tampilkan produk kategori suppositoria.", "catalog_category:Suppositoria"),
    ("Tampilkan produk kategori tetes.", "catalog_category:Tetes"),
    ("Tampilkan produk kategori topikal.", "catalog_category:Topikal (krim/salep/gel)"),
    ("Tampilkan produk kategori lainnya.", "catalog_category:Lainnya"),
    ("Cari Paracetamol kategori tablet.", "catalog_name_category:paracetamol|Tablet/Kapsul"),
    ("Cari produk Sanmol.", "catalog_name:sanmol"),
    ("Tampilkan produk kategori suplemen.", "catalog_category:Vitamin/Suplemen"),
]:
    add(G, q, "product_catalog", "success", validation)

# ---------------------------------------------------------------------------
# 2. Top-selling products (8)
# ---------------------------------------------------------------------------
G = "Produk terlaris"
for q in [
    "Produk apa yang paling laris di apotek?",
    "Tampilkan 10 produk dengan penjualan tertinggi.",
    "Obat apa yang paling banyak terjual?",
    "Produk mana yang menjadi best seller?",
    "Urutkan produk berdasarkan jumlah penjualan terbanyak.",
    "Produk apa yang paling laris bulan ini?",
    "Tampilkan produk terlaris kategori tablet.",
    "Apa saja produk dengan penjualan tertinggi?",
]:
    add(G, q, "top_selling_products", "success", "data_nonempty")

# ---------------------------------------------------------------------------
# 3. Sales trend (8)
# ---------------------------------------------------------------------------
G = "Tren penjualan"
for q in [
    "Bagaimana tren penjualan apotek?",
    "Berapa omzet penjualan setiap bulan?",
    "Apakah penjualan apotek meningkat atau menurun?",
    "Bagaimana perkembangan omzet dari bulan ke bulan?",
    "Hari apa yang memiliki rata-rata omzet tertinggi?",
    "Berapa total omzet penjualan apotek?",
    "Bulan apa yang memiliki omzet tertinggi?",
    "Bagaimana tren jumlah unit produk yang terjual?",
]:
    add(G, q, "sales_trend", "success", "data_nonempty")

# ---------------------------------------------------------------------------
# 4. Stock movement (12)
# ---------------------------------------------------------------------------
G = "Pergerakan stok"
for q, movement in [
    ("Obat apa saja yang pergerakannya cepat?", "fast"),
    ("Obat apa saja yang pergerakannya sedang?", "medium"),
    ("Obat apa saja yang pergerakannya lambat?", "slow"),
    ("Obat apa saja yang termasuk dead stock?", "dead"),
    ("Berapa jumlah produk dalam setiap kelas pergerakan stok?", "all"),
    ("Tampilkan produk fast-moving.", "fast"),
    ("Tampilkan produk medium-moving.", "medium"),
    ("Tampilkan produk slow-moving.", "slow"),
    ("Tampilkan produk yang tidak mengalami pergerakan.", "dead"),
    ("Produk apa yang jarang terjual?", "slow"),
    ("Produk apa yang paling cepat terjual?", "fast"),
    ("Tampilkan obat dengan perputaran stok rendah.", "slow"),
]:
    validation = "movement_all" if movement == "all" else f"movement_class:{movement}"
    add(G, q, "stock_movement", "success", validation)

# ---------------------------------------------------------------------------
# 5. Procurement recommendation (10)
# ---------------------------------------------------------------------------
G = "Rekomendasi pengadaan"
for q in [
    "Obat apa yang perlu segera dipesan?",
    "Tampilkan rekomendasi pengadaan obat.",
    "Produk mana yang perlu restock berdasarkan prediksi?",
    "Berapa jumlah pemesanan yang disarankan untuk setiap obat?",
    "Produk mana yang diperkirakan mengalami kekurangan stok?",
    "Obat apa saja yang harus segera di-restock?",
    "Tampilkan produk dengan status order now.",
    "Produk apa yang perlu dipesan pada pembelian berikutnya?",
    "Produk apa yang perlu diperiksa datanya?",
    "Berapa perkiraan kebutuhan stok untuk empat minggu ke depan?",
]:
    add(G, q, "procurement_recommendation", "success", "data_nonempty")

for q in [
    "Halo, apa kabar?",
    "Terima kasih.",
]:
    add("Small talk", q, "small_talk", "success", "response")

G = "Typo & obrolan santai"
for q, intent, validation in [
    ("prduk terlariss apa?", "top_selling_products", "data_nonempty"),
    ("stok yg lmbt laku apa aja", "stock_movement", "movement_class:slow"),
    ("cari paretamol", "product_catalog", "catalog_name:paracetamol"),
    ("brp omzet bln ini?", "sales_trend", "data_nonempty"),
    ("rekomendasi restok bln depan", "procurement_recommendation", "data_nonempty"),
    ("tampilkan smua obat", "product_catalog", "catalog_nonempty"),
    ("lagi apa?", "small_talk", "response"),
    ("kamu bot?", "small_talk", "response"),
    ("pagi", "small_talk", "response"),
    ("cerita dong, aku lagi gabut", "small_talk", "response"),
    ("udah makan belum?", "small_talk", "response"),
    ("kamu bisa apa aja?", "small_talk", "response"),
    ("makasih ya", "small_talk", "response"),
]:
    add(G, q, intent, "success", validation)

# ---------------------------------------------------------------------------
# 6. Out-of-scope and unsupported (10)
# ---------------------------------------------------------------------------
G = "Di luar cakupan"
for q in [
    "Berapa dosis Paracetamol untuk anak?",
    "Apa obat untuk menyembuhkan diabetes?",
    "Siapa presiden Indonesia?",
]:
    add(G, q, "unsupported", "unsupported", "out_of_scope")

add(G, "Kapan obat ini kedaluwarsa?", "expiry_monitoring",
    "not_implemented", "expiry")

for q in [
    "Apakah obat ini aman dikonsumsi ibu hamil?",
    "Bagaimana cara menyembuhkan demam?",
    "Berapa harga saham Bitcoin hari ini?",
    "Bagaimana cara membuat aplikasi?",
    "Apa itu blockchain?",
    "Berapa dosis obat yang harus diminum?",
]:
    # The current classifier may return unsupported or clarification for
    # conversational/out-of-domain prompts. Record the actual outcome.
    add(G, q, None, ("unsupported", "clarification"), "out_of_scope_flexible")

# ---------------------------------------------------------------------------
# 7. Robustness and wording variations (10)
# ---------------------------------------------------------------------------
G = "Robustness"
for q, intent, validation in [
    ("cari paracetamol", "product_catalog", "catalog_name:paracetamol"),
    ("PARACETAMOL", None, "response"),
    ("ada vitamin apa saja?", "product_catalog", "catalog_category:Vitamin/Suplemen"),
    ("obat yang slow moving apa aja?", "stock_movement", "movement_class:slow"),
    ("obat yang cepat laku apa aja?", "stock_movement", "movement_class:fast"),
    ("produk apa yang perlu dibeli lagi?", "procurement_recommendation", "data_nonempty"),
    ("omzet bulanannya bagaimana?", "sales_trend", "data_nonempty"),
    ("produk paling laris apa ya?", "top_selling_products", "data_nonempty"),
    ("tampilkan semua obat", "product_catalog", "catalog_nonempty"),
    ("cari produk yang namanya tidak ada di data", "product_catalog", "catalog_empty"),
]:
    add(G, q, intent, None if intent is None else "success", validation)


def value_of(obj: Any, key: str, default: Any = None) -> Any:
    """Read a field from Pydantic models or dictionaries."""
    if isinstance(obj, dict):
        return obj.get(key, default)
    if hasattr(obj, "model_dump"):
        return obj.model_dump().get(key, default)
    return getattr(obj, key, default)


def json_safe(value: Any) -> str:
    try:
        if hasattr(value, "model_dump"):
            value = value.model_dump()
        return json.dumps(value, ensure_ascii=False, default=str)
    except Exception:
        return str(value)


def validate_result(case: dict[str, Any], result: Any) -> tuple[bool, str]:
    actual_intent = value_of(result, "intent", "")
    actual_status = value_of(result, "status", "")
    data = value_of(result, "data")
    validation = case["validation"]

    expected_intent = case["expected_intent"]
    if expected_intent and actual_intent != expected_intent:
        return False, f"Intent tidak sesuai: aktual={actual_intent}"

    expected_status = case["expected_status"]
    if expected_status:
        allowed = (
            expected_status
            if isinstance(expected_status, tuple)
            else (expected_status,)
        )
        if actual_status not in allowed:
            return False, f"Status tidak sesuai: aktual={actual_status}, harapan={allowed}"

    if validation == "expiry":
        return actual_status == "not_implemented", "Expiry harus not_implemented"

    if validation == "out_of_scope":
        return actual_status == "unsupported", "Pertanyaan harus ditolak sebagai unsupported"

    if validation == "out_of_scope_flexible":
        return actual_status in ("unsupported", "clarification"), "Harus unsupported atau clarification"

    if validation.startswith("catalog_") or validation.startswith("movement_") or validation == "data_nonempty":
        if not isinstance(data, dict):
            return False, "Data respons bukan object/dict"

        products = data.get("products")
        if products is None:
            # Some DS responses (e.g. trends or summaries) use other keys.
            if validation == "data_nonempty":
                nonempty = bool(data)
                return nonempty, "Memeriksa data respons"
            return False, "Field products tidak ditemukan"

        if validation in ("catalog_nonempty", "catalog_name_category", "movement_all") or validation == "data_nonempty":
            if not products:
                return False, "Daftar products kosong"
            if validation == "movement_all":
                return True, "Data pergerakan stok tersedia"
            if validation == "catalog_nonempty":
                return True, "Katalog berisi produk"
            if validation == "data_nonempty":
                return True, "Data berisi produk"
        elif validation == "catalog_empty":
            return len(products) == 0, f"Jumlah produk hasil={len(products)}"
        elif validation.startswith("catalog_name:"):
            term = validation.split(":", 1)[1].lower()
            ok = bool(products) and all(term in str(p.get("name", "")).lower() for p in products)
            return ok, f"Memeriksa nama produk mengandung '{term}'"
        elif validation.startswith("catalog_category:"):
            category = validation.split(":", 1)[1]
            ok = bool(products) and all(p.get("category") == category for p in products)
            return ok, f"Memeriksa kategori '{category}'"
        elif validation.startswith("catalog_name_category:"):
            term, category = validation.split(":", 1)[1].split("|", 1)
            ok = bool(products) and all(
                term in str(p.get("name", "")).lower()
                and p.get("category") == category
                for p in products
            )
            return ok, f"Memeriksa nama '{term}' dan kategori '{category}'"
        elif validation.startswith("movement_class:"):
            movement = validation.split(":", 1)[1]
            if not products:
                return False, "Tidak ada produk untuk kelas pergerakan"
            ok = all(
                str(p.get("movement_class", "")).lower() == movement
                for p in products
            )
            return ok, f"Memeriksa movement_class='{movement}'"

    if validation == "response":
        return actual_status not in ("error",), "Memeriksa respons tidak error"

    return True, "Respons diterima; validasi khusus tidak diterapkan"


async def run_one(case: dict[str, Any]) -> dict[str, Any]:
    try:
        response = await process_chat(case["question"])
        actual_intent = value_of(response, "intent", "")
        confidence = value_of(response, "confidence", "")
        status = value_of(response, "status", "")
        answer = value_of(response, "answer", "")
        data = value_of(response, "data")

        passed, note = validate_result(case, response)

        products = data.get("products", []) if isinstance(data, dict) else []
        data_count = len(products) if isinstance(products, list) else ""

        return {
            "no": case["id"],
            "group": case["group"],
            "question": case["question"],
            "expected_intent": case["expected_intent"],
            "actual_intent": actual_intent,
            "confidence": confidence,
            "expected_status": (
                "|".join(case["expected_status"])
                if isinstance(case["expected_status"], tuple)
                else case["expected_status"]
            ),
            "actual_status": status,
            "data_count": data_count,
            "result": "PASS" if passed else "FAIL",
            "note": note,
            "answer": str(answer).replace("\n", " ")[:1000],
            "data_json": json_safe(data)[:5000],
        }

    except Exception as exc:
        return {
            "no": case["id"],
            "group": case["group"],
            "question": case["question"],
            "expected_intent": case["expected_intent"],
            "actual_intent": "",
            "confidence": "",
            "expected_status": str(case["expected_status"]),
            "actual_status": "exception",
            "data_count": "",
            "result": "ERROR",
            "note": f"{type(exc).__name__}: {exc}",
            "answer": "",
            "data_json": traceback.format_exc()[-3000:],
        }


async def main() -> None:
    print("=" * 78)
    print("APOTEKSYNC AI SERVICE — AUTOMATED FUNCTIONAL TEST")
    print("=" * 78)
    print(f"Total test case : {len(TEST_CASES)}")
    print(f"Output report   : {OUTPUT_FILE}")
    print()
    print("Pastikan Data Science API aktif sebelum melanjutkan.")
    print()

    results: list[dict[str, Any]] = []

    for index, case in enumerate(TEST_CASES, start=1):
        result = await run_one(case)
        results.append(result)

        status_icon = (
            "[PASS]" if result["result"] == "PASS"
            else "[ERROR]" if result["result"] == "ERROR"
            else "[FAIL]"
        )
        print(
            f"{index:02d}/{len(TEST_CASES):02d} {status_icon} "
            f"{case['group']} — {case['question']}"
        )
        if result["result"] != "PASS":
            print(f"     -> {result['note']}")

    fieldnames = [
        "no", "group", "question",
        "expected_intent", "actual_intent", "confidence",
        "expected_status", "actual_status",
        "data_count", "result", "note", "answer", "data_json",
    ]

    with OUTPUT_FILE.open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(results)

    passed = sum(r["result"] == "PASS" for r in results)
    failed = sum(r["result"] == "FAIL" for r in results)
    errors = sum(r["result"] == "ERROR" for r in results)

    print()
    print("=" * 78)
    print("RINGKASAN PENGUJIAN")
    print("=" * 78)
    print(f"Total : {len(results)}")
    print(f"PASS  : {passed}")
    print(f"FAIL  : {failed}")
    print(f"ERROR : {errors}")
    print(f"Report: {OUTPUT_FILE}")
    print()
    print("Catatan:")
    print("- FAIL berarti hasil aktual tidak memenuhi pemeriksaan otomatis.")
    print("- Periksa kolom note, actual_intent, confidence, dan actual_status.")
    print("- Beberapa variasi bahasa dapat gagal karena batas kemampuan classifier SVM.")
    print("- Periksa manual apakah jawaban dan isi data sesuai kebutuhan bisnis.")


if __name__ == "__main__":
    asyncio.run(main())
