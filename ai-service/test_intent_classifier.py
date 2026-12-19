
from app.services.intent_classifier import classify_intent

questions = [
    "Obat apa saja yang pergerakannya cepat?",
    "Tampilkan produk fast moving",
    "Obat apa saja yang pergerakannya sedang?",
    "Tampilkan produk dengan pergerakan stok menengah",
    "Obat apa saja yang pergerakannya lambat?",
    "Obat apa saja yang termasuk dead stock?",
]

for question in questions:
    result = classify_intent(question)

    print("\nPertanyaan:", question)
    print("Intent:", result["intent"])
    print("Confidence:", result["confidence"])
