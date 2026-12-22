import type { MonthlySalesSummary, SalesSummary } from "../../api";
import { formatCurrency } from "../../format";
import { Icon } from "../../components/atoms/Icon";
import { StatCard } from "../../components/molecules/StatCard";
import { TiltCard } from "../../components/organisms/TiltCard";
import MonthlyRevenueChart from "./MonthlyRevenueChart";
import { RestockCard } from "./RestockCard";
import { motion } from "motion/react";

export type LaporanViewProps = {
  summary: SalesSummary;
  months: MonthlySalesSummary[];
  peakMonth: MonthlySalesSummary | null;
  token: string;
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
    new Date(`${value}T00:00:00`),
  );
}

function formatMonth(value: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(`${value}T00:00:00`),
  );
}

const countFormatter = new Intl.NumberFormat("id-ID");

function formatCount(value: number): string {
  return countFormatter.format(value);
}

type SummaryMetricsProps = {
  transactionCount: number;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
};

function SummaryMetrics({
  transactionCount,
  unitsSold,
  revenue,
  cogs,
  grossProfit,
}: SummaryMetricsProps) {
  return (
    <>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-light-outline">
            Transaksi
          </dt>
          <dd className="mt-1 font-semibold tabular-nums text-light-on-surface">
            {formatCount(transactionCount)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-light-outline">
            Unit
          </dt>
          <dd className="mt-1 font-semibold tabular-nums text-light-on-surface">
            {formatCount(unitsSold)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-light-outline">
            Omzet
          </dt>
          <dd className="mt-1 font-semibold tabular-nums text-light-on-surface">
            {formatCurrency(revenue)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-light-outline">
            HPP
          </dt>
          <dd className="mt-1 font-semibold tabular-nums text-light-on-surface">
            {formatCurrency(cogs)}
          </dd>
        </div>
      </dl>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-light-outline-variant/40 pt-3">
        <span className="text-xs font-semibold text-light-on-surface-variant">Laba kotor</span>
        <span
          className={[
            "font-semibold tabular-nums",
            grossProfit < 0 ? "text-red-600" : "text-light-on-surface",
          ].join(" ")}
        >
          {formatCurrency(grossProfit)}
        </span>
      </div>
    </>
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

const easeOut = [0.16, 1, 0.3, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, delay: i * 0.05, ease: easeOut },
  }),
};

export function LaporanView({ summary, months, peakMonth, token }: LaporanViewProps) {
  return (
    <div className="dashboard-print space-y-5">
      <motion.header
        animate="show"
        className="dashboard-report-heading flex flex-wrap items-start justify-between gap-3"
        custom={0}
        initial="hidden"
        variants={fadeUp}
      >
        <div>
          <p className="text-sm font-semibold text-light-primary">Dashboard Pemilik</p>
          <h2 className="mt-1 font-display text-headline-lg text-light-on-surface">
            Ringkasan usaha
          </h2>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            {formatDate(summary.from)} – {formatDate(summary.to)}
          </p>
        </div>
        <span className="status-badge inline-flex items-center gap-2">
          <Icon className="size-4" name="database" />
          {getDataSourceLabel(summary.dataSource)}
        </span>
      </motion.header>

      <motion.div
        animate="show"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
        custom={1}
        initial="hidden"
        variants={fadeUp}
      >
        <TiltCard>
          <StatCard
            detail="Total transaksi selesai pada periode ini"
            icon="revenue"
            label="Omzet"
            value={formatCurrency(summary.revenue)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail="Transaksi selesai"
            icon="receipt"
            iconClass="bg-accent/15 text-accent"
            label="Transaksi"
            value={new Intl.NumberFormat("id-ID").format(summary.transactionCount)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail="Jumlah obat terjual"
            icon="inventory"
            iconClass="bg-light-tertiary-container/25 text-light-tertiary"
            label="Unit terjual"
            value={new Intl.NumberFormat("id-ID").format(summary.unitsSold)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail="Berdasarkan snapshot biaya saat transaksi"
            icon="cost"
            iconClass="bg-warning/15 text-warning"
            label="HPP"
            value={formatCurrency(summary.cogs)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail={
              summary.grossMargin === null
                ? "Belum ada omzet untuk menghitung margin"
                : `Margin ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1, style: "percent" }).format(summary.grossMargin)}`
            }
            icon="profit"
            iconClass="bg-success/15 text-success"
            label="Laba kotor"
            value={formatCurrency(summary.grossProfit)}
          />
        </TiltCard>
      </motion.div>

      <motion.section
        animate="show"
        className="panel"
        custom={2}
        initial="hidden"
        variants={fadeUp}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
              <Icon name="chart" />
            </span>
            <div>
              <h3 className="panel-title">Perbandingan omzet bulanan</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Omzet per bulan sesuai periode yang dipilih, berdasarkan transaksi selesai.
              </p>
            </div>
          </div>
          {peakMonth && summary.transactionCount > 0 ? (
            <div className="flex items-start gap-3 rounded-xl bg-light-secondary-container px-4 py-3 text-sm text-light-on-secondary-container">
              <Icon className="mt-0.5 size-5 text-light-primary" name="profit" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-light-primary">
                  Omzet tertinggi
                </p>
                <p className="mt-1 font-bold">{formatMonth(peakMonth.month)}</p>
                <p className="font-semibold">{formatCurrency(peakMonth.revenue)}</p>
              </div>
            </div>
          ) : null}
        </div>
        {summary.transactionCount === 0 ? (
          <p className="mt-5 rounded-xl bg-light-surface-container-low p-4 text-sm text-light-on-surface-variant">
            Belum ada transaksi pada periode ini. Grafik akan terisi setelah penjualan tercatat.
          </p>
        ) : null}
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-light-surface-container-low px-3 py-2 text-xs leading-5 text-light-on-surface-variant">
          <Icon className="size-4 text-light-primary" name="database" />
          Nilai batang berasal dari omzet transaksi selesai di database; bulan tanpa transaksi
          ditampilkan Rp 0.
        </p>
        <div className="mt-5">
          <MonthlyRevenueChart months={months} />
        </div>
      </motion.section>

      <div className="grid gap-5">
        <motion.section
          animate="show"
          className="panel"
          custom={3}
          initial="hidden"
          variants={fadeUp}
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Icon name="receipt" />
            </span>
            <div>
              <h3 className="panel-title">Rincian per bulan</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Angka transaksi, unit, omzet, HPP, dan laba kotor.
              </p>
            </div>
          </div>
          <div className="space-y-3 md:hidden print:hidden">
            {months.map((month) => (
              <article
                className="rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-low p-4 shadow-[0_12px_28px_-22px_rgba(13,80,70,0.45)]"
                key={month.month}
              >
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-display text-base font-bold text-light-on-surface">
                    {formatMonth(month.month)}
                  </h4>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-light-surface-container-lowest text-light-primary shadow-sm">
                    <Icon className="size-4" name="calendar" />
                  </span>
                </div>
                <SummaryMetrics
                  cogs={month.cogs}
                  grossProfit={month.grossProfit}
                  revenue={month.revenue}
                  transactionCount={month.transactionCount}
                  unitsSold={month.unitsSold}
                />
              </article>
            ))}
            <article className="rounded-2xl border border-light-primary/25 bg-light-secondary-container/70 p-4 shadow-[0_12px_28px_-22px_rgba(13,80,70,0.45)]">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-display text-base font-bold text-light-primary">
                  Total periode
                </h4>
                <span className="rounded-full bg-light-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-light-on-primary">
                  Ringkasan
                </span>
              </div>
              <SummaryMetrics
                cogs={summary.cogs}
                grossProfit={summary.grossProfit}
                revenue={summary.revenue}
                transactionCount={summary.transactionCount}
                unitsSold={summary.unitsSold}
              />
            </article>
          </div>
          <div className="hidden overflow-x-auto md:block print:block">
            <table className="data-table min-w-[40rem]">
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th>Transaksi</th>
                  <th>Unit</th>
                  <th>Omzet</th>
                  <th>HPP</th>
                  <th>Laba kotor</th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.month}>
                    <td className="font-semibold">{formatMonth(month.month)}</td>
                    <td>{formatCount(month.transactionCount)}</td>
                    <td>{formatCount(month.unitsSold)}</td>
                    <td>{formatCurrency(month.revenue)}</td>
                    <td>{formatCurrency(month.cogs)}</td>
                    <td className={month.grossProfit < 0 ? "text-red-600" : ""}>
                      {formatCurrency(month.grossProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total periode</th>
                  <td>{formatCount(summary.transactionCount)}</td>
                  <td>{formatCount(summary.unitsSold)}</td>
                  <td>{formatCurrency(summary.revenue)}</td>
                  <td>{formatCurrency(summary.cogs)}</td>
                  <td>{formatCurrency(summary.grossProfit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-4 text-xs leading-5 text-light-on-surface-variant">
            Laba kotor = omzet - HPP; belum termasuk biaya operasional, pajak, atau retur.
          </p>
        </motion.section>
      </div>

      <motion.div animate="show" className="no-print" custom={4} initial="hidden" variants={fadeUp}>
        <RestockCard token={token} />
      </motion.div>
    </div>
  );
}
