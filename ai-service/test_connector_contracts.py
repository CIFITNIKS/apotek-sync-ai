import asyncio

from app.services.chat_service import extract_procurement_status, process_chat
from app.services.response_formatter import format_sales_trend


def check_procurement_status() -> None:
    cases = {
        "Tampilkan produk dengan status order now.": "order_now",
        "Obat apa yang perlu segera dipesan?": "order_now",
        "Produk apa yang perlu dipesan pada pembelian berikutnya?": "next_po",
        "Produk apa yang perlu diperiksa datanya?": "check_data",
        "Tolong tampilkan data check-data.": "check_data",
        "Berikan rekomendasi pengadaan obat.": None,
    }

    for question, expected in cases.items():
        actual = extract_procurement_status(question)
        assert actual == expected, f"{question}: expected {expected}, got {actual}"


def check_sales_trend_newline() -> None:
    context = {
        "period": "2026-11",
        "points": [],
        "monthly": [
            {
                "period": "2026-11",
                "revenue": 1000,
                "growth_pct": None,
            }
        ],
        "avg_revenue_by_day": {},
    }
    answer = format_sales_trend(
        context,
        "Berapa total omzet penjualan apotek?",
    )

    assert "\\n" not in answer
    assert "\n" in answer
    assert "Rp1.000" in answer


def check_expiry_answer() -> None:
    response = asyncio.run(process_chat("Kapan obat ini kedaluwarsa?"))

    assert response.status == "not_implemented"
    assert response.intent == "expiry_monitoring"
    assert "menu Stok" in response.answer
    assert "tab Batch" in response.answer


def main() -> None:
    check_procurement_status()
    check_sales_trend_newline()
    check_expiry_answer()
    print("CONNECTOR_CONTRACTS_OK")


if __name__ == "__main__":
    main()
