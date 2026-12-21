import { useEffect, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { api, type MonthlySalesSummary, type SalesSummary } from "../../api";
import { errorMessage } from "../../format";
import { Icon } from "../../components/atoms/Icon";
import { AUTO_REFRESH_INTERVAL_MS, useAutoRefresh } from "../../hooks/useAutoRefresh";
import { LaporanView } from "./LaporanView";
import ActivityFeedCard from "./ActivityFeedCard";

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const today = getLocalDateString();
const currentYear = today.slice(0, 4);
const currentMonth = today.slice(0, 7);
const yearStart = `${currentYear}-01-01`;
const yearEnd = `${currentYear}-12-31`;
const maximumReportMonths = 60;

type PeriodMode = "year" | "range";

interface DateRange {
  from: string;
  to: string;
}

function getMonthCount(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + toMonth - fromMonth + 1;
}

function getSelectedDateRange(
  mode: PeriodMode,
  year: string,
  fromMonth: string,
  toMonth: string,
): DateRange | null {
  if (mode === "year") {
    if (!/^\d{4}$/.test(year) || Number(year) < 1900 || year > currentYear) {
      return null;
    }
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }
  const isValidMonth = (value: string) => {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    return match !== null && Number(match[2]) >= 1 && Number(match[2]) <= 12;
  };
  if (
    !isValidMonth(fromMonth) ||
    !isValidMonth(toMonth) ||
    fromMonth > toMonth ||
    toMonth > currentMonth
  ) {
    return null;
  }
  const [yearText, monthText] = toMonth.split("-");
  const lastDay = new Date(Number(yearText), Number(monthText), 0).getDate();
  return { from: `${fromMonth}-01`, to: `${toMonth}-${String(lastDay).padStart(2, "0")}` };
}

function getMonthlyBuckets(summary: SalesSummary): MonthlySalesSummary[] {
  const totalsByMonth = new Map(
    summary.monthlyBreakdown.map((month) => [month.month.slice(0, 7), month]),
  );
  const [fromYear, fromMonth] = summary.from.split("-").map(Number);
  const [toYear, toMonth] = summary.to.split("-").map(Number);
  const months: MonthlySalesSummary[] = [];
  for (let y = fromYear, m = fromMonth; y < toYear || (y === toYear && m <= toMonth);) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    months.push(
      totalsByMonth.get(key) ?? {
        month: `${key}-01`,
        transactionCount: 0,
        unitsSold: 0,
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
        grossMargin: null,
      },
    );
    m += 1;
    if (m > 12) {
      y += 1;
      m = 1;
    }
  }
  return months;
}

export default function OwnerDashboard({ token = "" }: { token?: string }) {
  const [periodMode, setPeriodMode] = useState<PeriodMode>("year");
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [fromMonth, setFromMonth] = useState(`${currentYear}-01`);
  const [toMonth, setToMonth] = useState(currentMonth);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    api
      .getSalesSummary(token, yearStart, yearEnd)
      .then((result) => {
        if (isCurrent) {
          setSummary(result);
          setLastUpdatedAt(new Date());
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent) setRefreshError(errorMessage(loadError));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  useAutoRefresh(async () => {
    if (isLoading) {
      return;
    }

    try {
      const result = await api.getSalesSummary(
        token,
        summary?.from ?? yearStart,
        summary?.to ?? yearEnd,
      );
      setSummary(result);
      setLastUpdatedAt(new Date());
      setRefreshError("");
    } catch (refreshFailure: unknown) {
      setRefreshError(errorMessage(refreshFailure));
    }
  });

  async function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setExportMessage("");
    const dateRange = getSelectedDateRange(periodMode, selectedYear, fromMonth, toMonth);
    if (!dateRange) {
      setError(
        periodMode === "year"
          ? "Masukkan tahun yang valid dan tidak melebihi tahun berjalan."
          : "Pilih rentang bulan yang valid dan tidak melebihi bulan berjalan.",
      );
      return;
    }
    if (getMonthCount(dateRange.from.slice(0, 7), dateRange.to.slice(0, 7)) > maximumReportMonths) {
      setError("Rentang laporan maksimal 5 tahun agar grafik tetap mudah dibaca.");
      return;
    }
    setIsLoading(true);
    try {
      setSummary(await api.getSalesSummary(token, dateRange.from, dateRange.to));
      setLastUpdatedAt(new Date());
      setRefreshError("");
    } catch (loadError: unknown) {
      setError(errorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  async function exportPdf() {
    if (!summary) return;
    setError("");
    setExportMessage("");
    setIsExporting(true);
    try {
      const [workbookModule, pembukuan] = await Promise.all([
        import("./salesReportWorkbook"),
        api.getPembukuan(token, summary.from, summary.to),
      ]);
      const fileName = workbookModule.downloadSalesReportPdf(
        summary,
        getMonthlyBuckets(summary),
        pembukuan.items,
      );
      setExportMessage(`File ${fileName} berhasil disiapkan. Periksa folder unduhan browser.`);
    } catch (exportError: unknown) {
      setError(errorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  }

  async function exportExcel() {
    if (!summary) return;
    setError("");
    setExportMessage("");
    setIsExporting(true);
    try {
      const [workbookModule, pembukuan] = await Promise.all([
        import("./salesReportWorkbook"),
        api.getPembukuan(token, summary.from, summary.to),
      ]);
      const fileName = workbookModule.downloadSalesReportWorkbook(
        summary,
        getMonthlyBuckets(summary),
        pembukuan.items,
      );
      setExportMessage(`File ${fileName} berhasil disiapkan. Periksa folder unduhan browser.`);
    } catch (exportError: unknown) {
      setError(errorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  }

  const months = summary ? getMonthlyBuckets(summary) : [];
  const selectedDateRange = getSelectedDateRange(periodMode, selectedYear, fromMonth, toMonth);
  const hasUnappliedFilters = Boolean(
    !selectedDateRange ||
    (summary && (summary.from !== selectedDateRange.from || summary.to !== selectedDateRange.to)),
  );
  const peakMonth = months.reduce<MonthlySalesSummary | null>(
    (best, month) => (best === null || month.revenue > best.revenue ? month : best),
    null,
  );

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <div className="dashboard-toolbar panel no-print">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
              <Icon name="filter" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-light-primary">
                Filter grafik & laporan
              </p>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Pilih satu tahun penuh atau rentang bulan untuk memuat omzet.
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-light-on-surface-variant">
                <Icon className="size-3.5" name="refresh" />
                {lastUpdatedAt
                  ? `Sinkron otomatis · terakhir ${lastUpdatedAt.toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}`
                  : `Sinkron otomatis setiap ${AUTO_REFRESH_INTERVAL_MS / 1000} detik`}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-high px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant">
            <Icon className="size-4" name="database" />
            Data transaksi tersimpan
          </span>
        </div>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <form className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={applyFilters}>
            <label className="field-label">
              <span className="inline-flex items-center gap-1.5">
                <Icon className="size-4 text-light-primary" name="filter" />
                Tampilan
              </span>
              <select
                className="field"
                onChange={(event) => {
                  if (event.target.value === "year" || event.target.value === "range")
                    setPeriodMode(event.target.value);
                }}
                value={periodMode}
              >
                <option value="year">Satu tahun penuh</option>
                <option value="range">Rentang bulan</option>
              </select>
            </label>
            {periodMode === "year" ? (
              <label className="field-label">
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="size-4 text-light-primary" name="calendar" />
                  Tahun
                </span>
                <input
                  className="field"
                  max={currentYear}
                  min="1900"
                  onChange={(event) => setSelectedYear(event.target.value)}
                  required
                  step="1"
                  type="number"
                  value={selectedYear}
                />
              </label>
            ) : (
              <>
                <label className="field-label">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="size-4 text-light-primary" name="calendar" />
                    Bulan awal
                  </span>
                  <input
                    className="field"
                    max={toMonth}
                    onChange={(event) => setFromMonth(event.target.value)}
                    required
                    type="month"
                    value={fromMonth}
                  />
                </label>
                <label className="field-label">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="size-4 text-light-primary" name="calendar" />
                    Bulan akhir
                  </span>
                  <input
                    className="field"
                    max={currentMonth}
                    min={fromMonth}
                    onChange={(event) => setToMonth(event.target.value)}
                    required
                    type="month"
                    value={toMonth}
                  />
                </label>
              </>
            )}
            <button className="button-primary self-end" disabled={isLoading} type="submit">
              <Icon name="chart" />
              {isLoading ? "Memuat omzet..." : "Terapkan filter"}
            </button>
          </form>
          <div className="grid gap-2 sm:grid-cols-3 xl:w-96 xl:shrink-0">
            <button
              className="button-secondary"
              disabled={!summary || isLoading || isExporting || hasUnappliedFilters}
              onClick={() => void exportExcel()}
              type="button"
            >
              <Icon name="download" />
              {isExporting ? "Menyiapkan..." : "Unduh Excel"}
            </button>
            <button
              className="button-secondary"
              disabled={!summary || isLoading || isExporting || hasUnappliedFilters}
              onClick={() => void exportPdf()}
              type="button"
            >
              <Icon name="download" />
              {isExporting ? "Menyiapkan..." : "Unduh PDF"}
            </button>
            <button
              className="button-primary"
              disabled={!summary || isLoading || hasUnappliedFilters}
              onClick={() => window.print()}
              type="button"
            >
              <Icon name="print" />
              Cetak
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-light-on-surface-variant">
          Excel dan PDF memuat ringkasan omzet serta pembukuan harian sesuai periode yang diterapkan.
        </p>
        {hasUnappliedFilters ? (
          <p className="mt-2 text-xs font-medium text-warning" role="status">
            Terapkan pilihan periode terlebih dahulu sebelum mengekspor.
          </p>
        ) : null}
        {exportMessage ? (
          <p className="notice-success mt-3" role="status">
            {exportMessage}
          </p>
        ) : null}
        {error ? (
          <p className="notice-error mt-4" role="alert">
            {error}
          </p>
        ) : null}
        {refreshError ? (
          <p className="notice-error mt-4" role="alert">
            Gagal memperbarui dashboard: {refreshError}
          </p>
        ) : null}
      </div>

      {isLoading && !summary ? (
        <div className="panel flex items-center gap-3" role="status">
          <div className="skeleton h-5 w-5 rounded-full" />
          <span className="text-sm text-light-on-surface-variant">
            Memuat ringkasan penjualan...
          </span>
        </div>
      ) : null}
      {!isLoading && !summary && !error ? (
        <div className="panel text-sm text-light-on-surface-variant">
          Ringkasan belum tersedia. Periksa koneksi lalu muat ulang.
        </div>
      ) : null}

      {summary ? (
        <>
          <LaporanView months={months} peakMonth={peakMonth} summary={summary} token={token} />
          <ActivityFeedCard token={token} />
        </>
      ) : null}
    </motion.section>
  );
}
