import { log } from "node:console";
import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const endDate = new Date(Date.UTC(2026, 11, 4));
const dayCount = 180;
const products = [
  {
    id: "SYN-MED-001",
    name: "Produk Demo A [SINTETIS]",
    category: "Kategori A [SINTETIS]",
    baseQty: 7,
    price: 1200,
    cost: 700,
    trend: 2.4,
  },
  {
    id: "SYN-MED-002",
    name: "Produk Demo B [SINTETIS]",
    category: "Kategori A [SINTETIS]",
    baseQty: 5,
    price: 2500,
    cost: 1500,
    trend: 1.2,
  },
  {
    id: "SYN-MED-003",
    name: "Produk Demo C [SINTETIS]",
    category: "Kategori B [SINTETIS]",
    baseQty: 9,
    price: 1800,
    cost: 1000,
    trend: -0.5,
  },
  {
    id: "SYN-MED-004",
    name: "Produk Demo D [SINTETIS]",
    category: "Kategori B [SINTETIS]",
    baseQty: 3,
    price: 3200,
    cost: 2100,
    trend: 1.8,
  },
  {
    id: "SYN-MED-005",
    name: "Produk Demo E [SINTETIS]",
    category: "Kategori C [SINTETIS]",
    baseQty: 6,
    price: 900,
    cost: 500,
    trend: 0.8,
  },
  {
    id: "SYN-MED-006",
    name: "Produk Demo F [SINTETIS]",
    category: "Kategori C [SINTETIS]",
    baseQty: 4,
    price: 4100,
    cost: 2800,
    trend: -0.8,
  },
  {
    id: "SYN-MED-007",
    name: "Produk Demo G [SINTETIS]",
    category: "Kategori D [SINTETIS]",
    baseQty: 2,
    price: 5500,
    cost: 3900,
    trend: 1.1,
  },
  {
    id: "SYN-MED-008",
    name: "Produk Demo H [SINTETIS]",
    category: "Kategori D [SINTETIS]",
    baseQty: 8,
    price: 1500,
    cost: 850,
    trend: 0.3,
  },
];
const weekdayFactors = [0.76, 1.04, 1.1, 1.05, 1.12, 1.18, 0.82];
const columns = [
  "date",
  "product_id",
  "product_name",
  "category",
  "quantity_sold",
  "transaction_count",
  "unit_selling_price_idr",
  "unit_cost_idr",
  "revenue_idr",
  "cogs_idr",
  "is_synthetic",
];

function csvCell(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function dateString(date) {
  return date.toISOString().slice(0, 10);
}

const startDate = new Date(endDate);
startDate.setUTCDate(startDate.getUTCDate() - dayCount + 1);
const rows = [];

for (let day = 0; day < dayCount; day += 1) {
  const date = new Date(startDate);
  date.setUTCDate(startDate.getUTCDate() + day);
  const weekdayFactor = weekdayFactors[date.getUTCDay()];

  for (const [productIndex, product] of products.entries()) {
    const wave = Math.sin(((day + productIndex * 9) * Math.PI) / 18) * 1.4;
    const deterministicVariation = ((day * 17 + productIndex * 11) % 7) - 3;
    const trend = (product.trend * day) / (dayCount - 1);
    const quantity = Math.max(
      0,
      Math.round(product.baseQty * weekdayFactor + wave + trend + deterministicVariation * 0.3),
    );
    const priceChange = day >= 90 && productIndex % 2 === 0 ? 100 : 0;
    const unitSellingPrice = product.price + priceChange;
    const unitCost = product.cost + Math.floor(priceChange / 2);

    rows.push([
      dateString(date),
      product.id,
      product.name,
      product.category,
      quantity,
      quantity === 0 ? 0 : Math.max(1, Math.round(quantity / 3)),
      unitSellingPrice,
      unitCost,
      quantity * unitSellingPrice,
      quantity * unitCost,
      true,
    ]);
  }
}

const csv = [columns.join(","), ...rows.map((row) => row.map(csvCell).join(",")), ""].join("\n");
const outputPath = resolve(dirname(fileURLToPath(import.meta.url)), "sales-daily.csv");

await writeFile(outputPath, csv, "utf8");
log(`Generated ${rows.length} synthetic daily rows: ${outputPath}`);
