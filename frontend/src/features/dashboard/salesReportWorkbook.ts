import * as XLSX from "@e965/xlsx";
import type { MonthlySalesSummary, SalesSummary } from "../../api";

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

export function createSalesReportWorkbook(
  summary: SalesSummary,
  months: MonthlySalesSummary[],
): { fileName: string; workbook: XLSX.WorkBook } {
  const rows: (string | number)[][] = [
    ["Laporan Omzet Apotek"],
    ["Periode", `${formatDate(summary.from)} - ${formatDate(summary.to)}`],
    ["Sumber data", getDataSourceLabel(summary.dataSource)],
    [],
    ["Bulan", "Transaksi", "Unit terjual", "Omzet (Rp)", "HPP (Rp)", "Laba kotor (Rp)"],
    ...months.map((month) => [
      formatMonth(month.month),
      month.transactionCount,
      month.unitsSold,
      month.revenue,
      month.cogs,
      month.grossProfit,
    ]),
    [
      "TOTAL",
      summary.transactionCount,
      summary.unitsSold,
      summary.revenue,
      summary.cogs,
      summary.grossProfit,
    ],
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 20 },
    { wch: 22 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Ringkasan Omzet");

  return {
    fileName: `laporan-omzet-${summary.from}-${summary.to}.xlsx`,
    workbook,
  };
}

export function downloadSalesReportWorkbook(
  summary: SalesSummary,
  months: MonthlySalesSummary[],
): string {
  const { fileName, workbook } = createSalesReportWorkbook(summary, months);
  XLSX.writeFile(workbook, fileName, { compression: true });
  return fileName;
}
