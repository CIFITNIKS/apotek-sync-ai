def format_currency_idr(value: int | float) -> str:
    """Format angka menjadi mata uang Rupiah."""
    amount = int(value)
    formatted = f"{amount:,}".replace(",", ".")
    return f"Rp{formatted}"


def format_number(value: int | float) -> str:
    """Format angka tanpa desimal yang tidak diperlukan."""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))

    return str(value).replace(".", ",")


def format_product_catalog(context: dict) -> str:
    """
    Membuat jawaban katalog produk secara deterministik
    berdasarkan respons DS.

    Tidak mengklaim snapshot stok sebagai stok live.
    """

    products = context.get("products", [])

    if not isinstance(products, list):
        raise ValueError("Format daftar produk DS tidak valid.")

    if not products:
        return "Belum ada produk dalam katalog."

    period = context.get("period", "Tidak diketahui")
    as_of = products[0].get("as_of", "Tidak diketahui")

    lines = [
        f"Berikut daftar produk dalam katalog periode {period}:",
        "",
    ]

    for index, product in enumerate(products, start=1):
        name = product.get("name", "Nama tidak tersedia")
        category = product.get("category", "Tidak tersedia")
        unit = product.get("unit", "Tidak tersedia")
        price = product.get("price")
        total_sold = product.get("total_sold")

        if price is None or total_sold is None:
            raise ValueError(
                f"Data harga atau penjualan produk {name} tidak tersedia."
            )

        lines.extend([
            f"{index}. {name}",
            f"   Kategori: {category}",
            f"   Harga: {format_currency_idr(price)} per {unit}",
            f"   Total terjual: {format_number(total_sold)} unit",
            "",
        ])

    lines.extend([
        f"Catatan: Data katalog mengacu pada periode {period}.",
        f"Snapshot data terakhir: {as_of}.",
        "Informasi ini bukan konfirmasi ketersediaan stok secara real-time.",
    ])

    return "\n".join(lines)


def format_top_selling_products(context: dict) -> str:
    """
    Menyusun daftar produk terlaris secara deterministik
    berdasarkan respons Top Selling Products dari DS.
    """

    products = context.get("products", [])

    if not isinstance(products, list):
        raise ValueError("Format produk terlaris DS tidak valid.")

    if not products:
        return "Belum ada data produk terlaris."

    period = context.get("period", "Tidak diketahui")
    count = context.get("count", len(products))

    lines = [
        f"Daftar produk terlaris periode {period}:",
        "",
    ]

    for index, product in enumerate(products, start=1):
        name = product.get("name")
        category = product.get("category")
        quantity_sold = product.get("quantity_sold")
        revenue = product.get("revenue")

        if (
            name is None
            or category is None
            or quantity_sold is None
            or revenue is None
        ):
            raise ValueError(
                "Data produk terlaris tidak lengkap."
            )

        lines.extend([
            f"{index}. {name}",
            f"   Kategori: {category}",
            f"   Jumlah terjual: {format_number(quantity_sold)} unit",
            f"   Pendapatan: {format_currency_idr(revenue)}",
            "",
        ])

    lines.extend([
        f"Total produk ditampilkan: {format_number(count)}",
        f"Periode data: {period}.",
        "Catatan: Data berdasarkan hasil analisis Data Science API.",
    ])

    return "\n".join(lines)


def format_sales_trend(context: dict) -> str:
    """
    Menyusun informasi tren penjualan secara deterministik
    berdasarkan respons Sales Trend dari DS.
    """

    points = context.get("points", [])
    monthly = context.get("monthly", [])
    avg_revenue_by_day = context.get("avg_revenue_by_day", {})

    if not isinstance(points, list):
        raise ValueError("Format tren mingguan tidak valid.")

    if not isinstance(monthly, list):
        raise ValueError("Format tren bulanan tidak valid.")

    if not isinstance(avg_revenue_by_day, dict):
        raise ValueError("Format rata-rata omzet harian tidak valid.")

    if not points and not monthly:
        return "Belum ada data tren penjualan."

    lines = [
        "ANALISIS TREN PENJUALAN APOTEK",
        f"Periode: {context.get('period', 'Tidak diketahui')}",
        "",
        "TREN PENJUALAN MINGGUAN",
    ]

    for point in points:
        date = point.get("date", "Tidak tersedia")
        revenue = point.get("revenue")
        quantity_sold = point.get("quantity_sold")

        if revenue is None or quantity_sold is None:
            raise ValueError("Data tren mingguan tidak lengkap.")

        lines.extend([
            f"\n{date}:",
            f"- Omzet: {format_currency_idr(revenue)}",
            f"- Unit terjual: {format_number(quantity_sold)}",
        ])

    lines.extend([
        "",
        "TREN OMZET BULANAN",
    ])

    for item in monthly:
        period = item.get("period", "Tidak tersedia")
        revenue = item.get("revenue")
        growth_pct = item.get("growth_pct")

        if revenue is None:
            raise ValueError("Data omzet bulanan tidak lengkap.")

        growth_text = (
            "Tidak tersedia"
            if growth_pct is None
            else f"{format_number(growth_pct)}%"
        )

        lines.extend([
            f"\n{period}:",
            f"- Omzet: {format_currency_idr(revenue)}",
            f"- Pertumbuhan: {growth_text}",
        ])

    lines.extend([
        "",
        "HARI PALING RAMAI",
        f"- {context.get('busiest_day', 'Tidak tersedia')}",
    ])

    if avg_revenue_by_day:
        lines.extend([
            "",
            "RATA-RATA OMZET BERDASARKAN HARI",
        ])

        for day, revenue in avg_revenue_by_day.items():
            lines.append(
                f"- {day}: {format_currency_idr(revenue)}"
            )

    lines.extend([
        "",
        "Catatan: Data tren penjualan berdasarkan "
        "hasil analisis historis Data Science API.",
    ])

    return "\n".join(lines)


def format_stock_movement(context: dict) -> str:
    """
    Menyusun analisis pergerakan stok secara deterministik
    berdasarkan respons Stock Movement dari DS.
    """

    summary = context.get("summary", [])
    products = context.get("products", [])

    if not isinstance(summary, list):
        raise ValueError("Format ringkasan stock movement tidak valid.")

    if not isinstance(products, list):
        raise ValueError("Format daftar stock movement tidak valid.")

    if not summary and not products:
        return "Belum ada data pergerakan stok."

    period = context.get("period", "Tidak diketahui")
    as_of = context.get("as_of", "Tidak diketahui")
    count = context.get("count", len(products))

    movement_labels = {
        "fast": "Cepat Laku (Fast)",
        "medium": "Cukup Laku (Medium)",
        "slow": "Lambat Laku (Slow)",
        "dead": "Tidak Bergerak (Dead)",
    }

    lines = [
        "ANALISIS PERGERAKAN STOK APOTEK",
        f"Periode: {period}",
        f"Snapshot data: {as_of}",
        "",
        "RINGKASAN KELAS PERGERAKAN STOK",
    ]

    for item in summary:
        movement_class = item.get("movement_class", "unknown")
        label = movement_labels.get(
            movement_class,
            movement_class,
        )
        product_count = item.get("products")
        stock_value = item.get("stock_value")

        if product_count is None or stock_value is None:
            raise ValueError(
                "Data ringkasan kelas pergerakan tidak lengkap."
            )

        lines.extend([
            f"\n{label}:",
            f"- Jumlah produk: {format_number(product_count)}",
            f"- Nilai stok: {format_currency_idr(stock_value)}",
        ])

    lines.extend([
        "",
        "DETAIL PERGERAKAN PRODUK",
    ])

    for index, product in enumerate(products, start=1):
        name = product.get("name", "Nama tidak tersedia")
        category = product.get("category", "Tidak tersedia")
        current_stock = product.get("current_stock")
        days_since_last_sale = product.get("days_since_last_sale")
        movement_class = product.get("movement_class", "unknown")
        probability = product.get("prob_sold_next_4w")

        movement_label = movement_labels.get(
            movement_class,
            movement_class,
        )

        stock_text = (
            "Tidak tersedia"
            if current_stock is None
            else format_number(current_stock)
        )

        days_text = (
            "Tidak ada penjualan tercatat"
            if days_since_last_sale is None
            else f"{format_number(days_since_last_sale)} hari"
        )

        probability_text = (
            "Tidak tersedia"
            if probability is None
            else f"{format_number(probability * 100)}%"
        )

        lines.extend([
            f"\n{index}. {name}",
            f"- Kategori: {category}",
            f"- Stok saat snapshot: {stock_text}",
            f"- Hari sejak penjualan terakhir: {days_text}",
            f"- Kelas pergerakan: {movement_label}",
            f"- Probabilitas terjual dalam 4 minggu: {probability_text}",
        ])

    lines.extend([
        "",
        f"Total produk dalam dataset: {format_number(count)}",
        f"Produk yang ditampilkan: {format_number(len(products))}",
        "",
        "METODE ANALISIS",
    ])

    method = context.get("method", {})

    if isinstance(method, dict):
        movement_method = method.get(
            "movement_class",
            "Tidak tersedia",
        )
        prediction_method = method.get(
            "prob_sold_next_4w",
            "Tidak tersedia",
        )

        lines.extend([
            f"- Klasifikasi pergerakan: {movement_method}",
            f"- Prediksi peluang terjual: {prediction_method}",
        ])

    lines.extend([
        "",
        "Catatan: Kelas pergerakan stok menggunakan hasil "
        "clustering, sedangkan probabilitas terjual dalam "
        "4 minggu merupakan hasil classification.",
        "Data stok mengacu pada snapshot historis, bukan "
        "ketersediaan stok secara real-time.",
    ])

    return "\n".join(lines)


def format_business_summary(context: dict) -> str:
    """
    Menyusun ringkasan bisnis secara deterministik
    berdasarkan data dari DS.
    """

    kpi_monthly = context.get("kpi_monthly", [])
    top_products = context.get("top_products", [])
    key_findings = context.get("key_findings", [])

    if not isinstance(kpi_monthly, list):
        raise ValueError("Format KPI bulanan tidak valid.")

    if not isinstance(top_products, list):
        raise ValueError("Format produk teratas tidak valid.")

    if not isinstance(key_findings, list):
        raise ValueError("Format temuan utama tidak valid.")

    lines = [
        "Ringkasan kondisi bisnis apotek",
        f"Periode: {context.get('period', 'Tidak tersedia')}",
        "",
        "RINGKASAN KPI BULANAN",
    ]

    for item in kpi_monthly:
        periode = item.get("periode", "Tidak tersedia")

        lines.extend([
            f"\n{periode}:",
            f"- Hari buka: {format_number(item['hari_buka'])}",
            f"- Obat terjual: {format_number(item['obat_terjual'])}",
            f"- Unit terjual: {format_number(item['unit_terjual'])}",
            f"- Omzet rinci per obat: {format_currency_idr(item['omzet_rinci_per_obat'])}",
            f"- Tambahan: {format_currency_idr(item['tambahan'])}",
            f"- Omzet kotor: {format_currency_idr(item['omzet_kotor'])}",
            f"- Pengeluaran: {format_currency_idr(item['pengeluaran'])}",
            f"- Omzet bersih: {format_currency_idr(item['omzet_bersih'])}",
            f"- Omzet tidak dirinci: {format_number(item['persen_tidak_dirinci'])}%",
        ])

    lines.extend([
        "",
        "TEMUAN UTAMA",
    ])

    for finding in key_findings:
        lines.append(f"- {finding}")

    lines.extend([
        "",
        "PRODUK TERATAS BERDASARKAN PENDAPATAN",
    ])

    for index, product in enumerate(top_products, start=1):
        lines.append(
            f"{index}. {product['name']} "
            f"({product['category']})"
        )
        lines.append(
            f"   Terjual: {format_number(product['quantity_sold'])} unit"
        )
        lines.append(
            f"   Pendapatan: {format_currency_idr(product['revenue'])}"
        )

    lines.extend([
        "",
        "Catatan: Ringkasan menggunakan data historis "
        "yang disediakan oleh Data Science API.",
        "Informasi stok live harus diperoleh dari API backend.",
    ])

    return "\n".join(lines)


def format_procurement_recommendation(context: dict) -> str:
    """
    Menyusun rekomendasi pengadaan secara deterministik
    berdasarkan respons Procurement Recommendation dari DS.
    """

    products = context.get("products", [])

    if not isinstance(products, list):
        raise ValueError("Format daftar rekomendasi pengadaan tidak valid.")

    if not products:
        return "Belum ada data rekomendasi pengadaan."

    status_labels = {
        "order_now": "Segera Pesan (Order Now)",
        "next_po": "Pemesanan Berikutnya (Next PO)",
        "check_data": "Perlu Pemeriksaan Data (Check Data)",
    }

    period = context.get("period", "Tidak diketahui")
    forecast_window = context.get("forecast_window", {})
    model = context.get("model", "Tidak tersedia")
    model_wape_pct = context.get("model_wape_pct")
    safety_stock_pct = context.get("safety_stock_pct")
    count = context.get("count", len(products))

    if not isinstance(forecast_window, dict):
        raise ValueError("Format periode prediksi pengadaan tidak valid.")

    lines = [
        "REKOMENDASI PENGADAAN OBAT",
        f"Periode analisis: {period}",
    ]

    forecast_start = forecast_window.get("start")
    forecast_end = forecast_window.get("end")

    if forecast_start is not None and forecast_end is not None:
        lines.append(
            f"Periode prediksi: {forecast_start} sampai {forecast_end}"
        )

    lines.extend([
        "",
        "DETAIL REKOMENDASI PRODUK",
    ])

    status_counts = {
        "order_now": 0,
        "next_po": 0,
        "check_data": 0,
    }

    for index, product in enumerate(products, start=1):
        if not isinstance(product, dict):
            raise ValueError("Format data produk rekomendasi tidak valid.")

        name = product.get("name", "Nama tidak tersedia")
        category = product.get("category", "Tidak tersedia")
        current_stock = product.get("current_stock")
        forecast_qty = product.get("forecast_qty_4w")
        days_until_stockout = product.get("days_until_stockout")
        recommended_order_qty = product.get("recommended_order_qty")
        status = product.get("status", "unknown")

        if status in status_counts:
            status_counts[status] += 1

        stock_text = (
            "Tidak tersedia"
            if current_stock is None
            else format_number(current_stock)
        )

        forecast_text = (
            "Tidak tersedia"
            if forecast_qty is None
            else f"{format_number(round(forecast_qty, 1))} unit"
        )

        stockout_text = (
            "Tidak dapat diperkirakan"
            if days_until_stockout is None
            else f"{format_number(round(days_until_stockout, 1))} hari"
        )

        order_text = (
            "Tidak tersedia"
            if recommended_order_qty is None
            else f"{format_number(recommended_order_qty)} unit"
        )

        status_text = status_labels.get(status, status)

        lines.extend([
            f"\n{index}. {name}",
            f"- Kategori: {category}",
            f"- Stok saat snapshot: {stock_text}",
            f"- Prediksi kebutuhan 4 minggu: {forecast_text}",
            f"- Perkiraan waktu stok habis: {stockout_text}",
            f"- Rekomendasi jumlah pemesanan: {order_text}",
            f"- Status: {status_text}",
        ])

    lines.extend([
        "",
        "RINGKASAN STATUS PRODUK YANG DITAMPILKAN",
        f"- Segera pesan: {status_counts['order_now']} produk",
        f"- Pemesanan berikutnya: {status_counts['next_po']} produk",
        f"- Perlu pemeriksaan data: {status_counts['check_data']} produk",
        f"Total produk dalam dataset: {format_number(count)}",
        f"Produk yang ditampilkan: {format_number(len(products))}",
        "",
        "METODE PREDIKSI",
        f"- Model: {model}",
    ])

    if model_wape_pct is not None:
        lines.append(
            f"- WAPE model: {format_number(model_wape_pct)}%"
        )

    if safety_stock_pct is not None:
        lines.append(
            f"- Safety stock: {format_number(safety_stock_pct)}%"
        )

    lines.extend([
        "",
        "Catatan: Rekomendasi jumlah pemesanan memperhitungkan "
        "prediksi kebutuhan dan safety stock dari Data Science API.",
        "Data stok mengacu pada snapshot yang disediakan DS, "
        "bukan ketersediaan stok secara real-time.",
        "Produk berstatus check_data perlu diverifikasi datanya "
        "sebelum keputusan pemesanan dilakukan.",
    ])

    return "\n".join(lines)


def format_expiry_monitoring(context: dict) -> str:
    """
    Menyusun daftar batch obat mendekati kedaluwarsa secara deterministik
    berdasarkan data real-time PostgreSQL melalui Backend API.
    """

    items = context.get("items", [])
    days = context.get("window_days", 90)

    if not isinstance(items, list):
        raise ValueError("Format daftar batch kedaluwarsa tidak valid.")

    if not items:
        return (
            f"Tidak ada batch obat dengan stok aktif yang kedaluwarsa "
            f"dalam {format_number(days)} hari ke depan."
        )

    lines = [
        f"DAFTAR BATCH OBAT MENDEKATI KEDALUWARSA (RENTANG {format_number(days)} HARI)",
        "",
    ]

    for index, item in enumerate(items, start=1):
        name = item.get("medicine_name", "Nama tidak tersedia")
        unit = item.get("unit", "unit")
        batch_number = item.get("batch_number", "-")
        qty_on_hand = item.get("qty_on_hand", 0)
        expires_on = item.get("expires_on", "-")
        days_until_expiry = item.get("days_until_expiry", 0)

        status = (
            f"sudah lewat {format_number(abs(days_until_expiry))} hari"
            if days_until_expiry < 0
            else f"sisa {format_number(days_until_expiry)} hari"
        )

        lines.extend([
            f"{index}. {name} (Batch {batch_number})",
            f"   Stok: {format_number(qty_on_hand)} {unit}",
            f"   Tanggal kedaluwarsa: {expires_on} ({status})",
            "",
        ])

    lines.append(
        "Catatan: Data batch dan tanggal kedaluwarsa diambil secara real-time dari database apotek."
    )

    return "\n".join(lines)


def format_daily_sales(context: dict) -> str:
    """
    Menyusun ringkasan penjualan harian secara deterministik
    berdasarkan data real-time PostgreSQL melalui Backend API.
    """

    sales_date = context.get("sales_date", "hari ini")
    tx_count = context.get("transaction_count", 0)
    revenue = context.get("total_revenue", 0)
    units = context.get("total_units_sold", 0)
    top_items = context.get("top_items", [])

    if not isinstance(top_items, list):
        raise ValueError("Format daftar item penjualan harian tidak valid.")

    if tx_count == 0:
        return f"Belum ada transaksi penjualan yang selesai pada tanggal {sales_date}."

    lines = [
        f"RINGKASAN PENJUALAN HARIAN ({sales_date})",
        f"- Total transaksi: {format_number(tx_count)}",
        f"- Total unit terjual: {format_number(units)}",
        f"- Total omzet: {format_currency_idr(round(revenue))}",
    ]

    if top_items:
        lines.extend([
            "",
            "OBAT TERLARIS HARI INI",
        ])

        for index, item in enumerate(top_items[:5], start=1):
            name = item.get("medicine_name", "Nama tidak tersedia")
            unit = item.get("unit", "unit")
            qty_sold = item.get("qty_sold", 0)
            item_revenue = item.get("revenue", 0)

            lines.append(
                f"{index}. {name} - {format_number(qty_sold)} {unit} "
                f"({format_currency_idr(round(item_revenue))})"
            )

    lines.extend([
        "",
        "Catatan: Data penjualan diambil secara real-time dari database apotek.",
    ])

    return "\n".join(lines)


def format_realtime_stock(context: dict) -> str:
    """
    Menyusun informasi stok obat real-time secara deterministik
    berdasarkan data PostgreSQL melalui Backend API.
    """

    items = context.get("items", [])
    threshold = context.get("threshold", 20)

    if not isinstance(items, list):
        raise ValueError("Format daftar stok real-time tidak valid.")

    if not items:
        return (
            f"Tidak ada obat dengan stok di bawah atau sama dengan "
            f"{format_number(threshold)} unit saat ini."
        )

    lines = [
        f"DAFTAR STOK OBAT REAL-TIME (AMBANG <= {format_number(threshold)} UNIT)",
        "",
    ]

    for index, item in enumerate(items, start=1):
        name = item.get("medicine_name", "Nama tidak tersedia")
        category = item.get("category_name", "Tidak tersedia")
        unit = item.get("unit", "unit")
        total_stock = item.get("total_stock", 0)
        nearest_expiry = item.get("nearest_expiry") or "-"

        lines.extend([
            f"{index}. {name} ({category})",
            f"   Sisa stok: {format_number(total_stock)} {unit}",
            f"   Kedaluwarsa terdekat: {nearest_expiry}",
            "",
        ])

    lines.append(
        "Catatan: Data stok diambil secara real-time dari database apotek."
    )

    return "\n".join(lines)