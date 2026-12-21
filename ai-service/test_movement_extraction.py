
from app.services.chat_service import extract_movement_class


questions = [
    "Obat apa saja yang pergerakannya lambat?",
    "Obat apa yang pergerakan stoknya lambat?",
    "Tampilkan produk slow moving",
    "Cari obat yang perputarannya lambat",
    "Tampilkan produk fast moving",
    "Apa saja dead stock?",
    "Obat apa saja yang pergerakannya cepat?",
    "Tampilkan produk fast moving",
    "Obat apa saja yang pergerakannya sedang?",
    "Tampilkan produk dengan pergerakan stok menengah",
    "Obat apa saja yang termasuk dead stock?",
    "Tampilkan produk yang tidak bergerak",
]


for question in questions:
    print(
        question,
        "=>",
        extract_movement_class(question)
    )
