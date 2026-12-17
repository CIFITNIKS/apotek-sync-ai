
import asyncio

from app.services.gemini_service import compose_answer


async def main():
    context = {
        "analysis_type": "business_summary",
        "period": "2026-11",
        "data_source": "operational",
        "top_products": [
            {
                "name": "Imboost Force",
                "quantity_sold": 117,
                "revenue": 1170000,
            }
        ],
    }

    question = "Apa produk terlaris berdasarkan data ini?"

    answer = await compose_answer(
        question=question,
        context=context,
    )

    print("=" * 50)
    print("PERTANYAAN:")
    print(question)

    print("\nDATA CONTEXT:")
    print(context)

    print("\nJAWABAN GEMINI:")
    print(answer)
    print("=" * 50)


if __name__ == "__main__":
    asyncio.run(main())
