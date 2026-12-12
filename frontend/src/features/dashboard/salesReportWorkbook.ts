import * as XLSX from "xlsx-js-style";
import type { MonthlySalesSummary, PembukuanRow, SalesSummary } from "../../api";

interface StyledCell {
  v: string | number;
  t: "s" | "n";
  z?: string;
  s?: Record<string, unknown>;
}

function text(value: string, bold = false): StyledCell {
  return {
    v: value,
    t: "s",
    s: {
      font: { name: "Calibri", sz: 11, bold },
      alignment: { vertical: "center" },
    },
  };
}

function num(value: number, bold = false): StyledCell {
  return {
    v: value,
    t: "n",
    z: "#,##0",
    s: {
      font: { name: "Calibri", sz: 11, bold },
      alignment: { vertical: "center", horizontal: "right" },
    },
  };
}

function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(`${month}T00:00:00`),
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
    new Date(`${value}T00:00:00`),
  );
}

function formatShortDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).format(new Date(`${value}T00:00:00`));
}

function getDataSourceLabel(dataSource: SalesSummary["dataSource"]): string {
  switch (dataSource) {
    case "operational":
      return "Data operasional";
    case "synthetic":
      return "Data sintetis";
    case "mixed":
      return "Data campuran";
    case "empty":
      return "Belum ada transaksi";
  }
}

function setCell(worksheet: XLSX.WorkSheet, row: number, col: number, cell: StyledCell): void {
  const ref = XLSX.utils.encode_cell({ r: row, c: col });
  worksheet[ref] = cell;
}

function sheetRef(maxRow: number, maxCol: number): string {
  return `A1:${XLSX.utils.encode_cell({ r: maxRow, c: maxCol })}`;
}

function buildSummarySheet(summary: SalesSummary, months: MonthlySalesSummary[]): XLSX.WorkSheet {
  const worksheet: XLSX.WorkSheet = {};
  const rows: StyledCell[][] = [
    [text("Laporan Omzet Apotek", true)],
    [text("Periode", true), text(`${formatDate(summary.from)} - ${formatDate(summary.to)}`)],
    [text("Sumber data", true), text(getDataSourceLabel(summary.dataSource))],
    [],
    [
      text("Bulan", true),
      text("Transaksi", true),
      text("Unit terjual", true),
      text("Omzet (Rp)", true),
      text("HPP (Rp)", true),
      text("Laba kotor (Rp)", true),
    ],
    ...months.map((month) => [
      text(formatMonth(month.month)),
      num(month.transactionCount),
      num(month.unitsSold),
      num(month.revenue),
      num(month.cogs),
      num(month.grossProfit),
    ]),
    [
      text("TOTAL", true),
      num(summary.transactionCount, true),
      num(summary.unitsSold, true),
      num(summary.revenue, true),
      num(summary.cogs, true),
      num(summary.grossProfit, true),
    ],
  ];

  rows.forEach((row, rowIndex) => {
    row.forEach((cell, colIndex) => setCell(worksheet, rowIndex, colIndex, cell));
  });
  worksheet["!ref"] = sheetRef(rows.length - 1, 5);
  worksheet["!cols"] = [
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ];
  worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
  return worksheet;
}

function eachDateInRange(from: string, to: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function monthRangeLabel(month: string): string {
  return formatMonth(month);
}

function clampMonthToRange(
  month: string,
  from: string,
  to: string,
): { from: string; to: string } | null {
  const monthStart = `${month}-01`;
  const [year, mon] = month.split("-").map(Number);
  const monthEnd = new Date(Date.UTC(year, mon, 0)).toISOString().slice(0, 10);
  const start = monthStart < from ? from : monthStart;
  const end = monthEnd > to ? to : monthEnd;
  if (start > end) return null;
  return { from: start, to: end };
}

function buildPembukuanSheet(
  rows: PembukuanRow[],
  range: { from: string; to: string },
): XLSX.WorkSheet {
  const worksheet: XLSX.WorkSheet = {};
  const dates = eachDateInRange(range.from, range.to);
  const medicineNames = Array.from(new Set(rows.map((row) => row.namaObat))).sort((a, b) =>
    a.localeCompare(b, "id"),
  );
  const byKey = new Map(rows.map((row) => [`${row.tanggal}__${row.namaObat}`, row]));

  setCell(worksheet, 0, 0, text("Nama Obat", true));
  const merges: XLSX.Range[] = [];
  dates.forEach((date, index) => {
    const baseCol = 1 + index * 3;
    setCell(worksheet, 0, baseCol, text(formatShortDate(date), true));
    merges.push({ s: { r: 0, c: baseCol }, e: { r: 0, c: baseCol + 2 } });
    setCell(worksheet, 1, baseCol, text("Terjual", true));
    setCell(worksheet, 1, baseCol + 1, text("Sisa Stok", true));
    setCell(worksheet, 1, baseCol + 2, text("Pemasukan", true));
  });

  medicineNames.forEach((name, nameIndex) => {
    const rowIndex = 2 + nameIndex;
    setCell(worksheet, rowIndex, 0, text(name));
    dates.forEach((date, dateIndex) => {
      const baseCol = 1 + dateIndex * 3;
      const row = byKey.get(`${date}__${name}`);
      if (!row) return;
      setCell(worksheet, rowIndex, baseCol, num(row.terjual));
      setCell(worksheet, rowIndex, baseCol + 1, num(row.sisaStok));
      setCell(worksheet, rowIndex, baseCol + 2, num(row.pemasukan));
    });
  });

  const maxRow = Math.max(1, medicineNames.length + 1);
  const maxCol = Math.max(0, dates.length * 3);
  worksheet["!ref"] = sheetRef(maxRow, maxCol);
  worksheet["!merges"] = merges;
  const cols: XLSX.ColInfo[] = [{ wch: 34 }];
  dates.forEach(() => {
    cols.push({ wch: 9 }, { wch: 10 }, { wch: 12 });
  });
  worksheet["!cols"] = cols;
  worksheet["!autofilter"] = { ref: sheetRef(Math.max(1, medicineNames.length + 1), maxCol) };
  return worksheet;
}

export function createSalesReportWorkbook(
  summary: SalesSummary,
  months: MonthlySalesSummary[],
  pembukuanRows: PembukuanRow[],
): { fileName: string; workbook: XLSX.WorkBook } {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, buildSummarySheet(summary, months), "Ringkasan Omzet");

  const rowsByMonth = new Map<string, PembukuanRow[]>();
  for (const row of pembukuanRows) {
    const month = row.tanggal.slice(0, 7);
    const list = rowsByMonth.get(month) ?? [];
    list.push(row);
    rowsByMonth.set(month, list);
  }

  for (const monthSummary of months) {
    const month = monthSummary.month;
    const range = clampMonthToRange(month, summary.from, summary.to);
    if (!range) continue;
    const monthRows = rowsByMonth.get(month) ?? [];
    const sheet = buildPembukuanSheet(monthRows, range);
    XLSX.utils.book_append_sheet(workbook, sheet, monthRangeLabel(month).slice(0, 31));
  }

  return {
    fileName: `laporan-omzet-${summary.from}-${summary.to}.xlsx`,
    workbook,
  };
}

export function downloadSalesReportWorkbook(
  summary: SalesSummary,
  months: MonthlySalesSummary[],
  pembukuanRows: PembukuanRow[],
): string {
  const { fileName, workbook } = createSalesReportWorkbook(summary, months, pembukuanRows);
  XLSX.writeFile(workbook, fileName, { compression: true });
  return fileName;
}
