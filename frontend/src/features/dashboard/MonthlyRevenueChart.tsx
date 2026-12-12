import { motion } from "motion/react";
import type { MonthlySalesSummary } from "../../api";
import { formatCurrency } from "../../format";

const chartHeight = 340;
const plotTop = 24;
const plotBottom = 276;
const plotLeft = 82;
const plotRight = 24;

const compactCurrency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  notation: "compact",
  maximumFractionDigits: 1,
});

function getMonthLabel(month: string, includeYear: boolean): string {
  const [yearText, monthText] = month.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1, 1);
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    ...(includeYear ? { year: "2-digit" } : {}),
  }).format(date);
}

export default function MonthlyRevenueChart({ months }: { months: MonthlySalesSummary[] }) {
  const chartWidth = Math.max(720, months.length * 74);
  const plotWidth = chartWidth - plotLeft - plotRight;
  const plotHeight = plotBottom - plotTop;
  const slotWidth = months.length === 0 ? plotWidth : plotWidth / months.length;
  const barWidth = Math.min(44, slotWidth * 0.62);
  const maxRevenue = Math.max(1, ...months.map((month) => month.revenue));
  const includeYear = months.length > 12;

  return (
    <div className="overflow-x-auto pb-2">
      <svg
        aria-label="Grafik batang perbandingan omzet bulanan"
        className="revenue-chart"
        height={chartHeight}
        role="img"
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        width={chartWidth}
      >
        <defs>
          <linearGradient id="revenue-bar-gradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#0D8A7A" />
            <stop offset="100%" stopColor="#21C45D" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = plotBottom - fraction * plotHeight;
          return (
            <g key={fraction}>
              <line
                stroke="#D9E3E0"
                strokeDasharray={fraction === 0 ? undefined : "4 6"}
                x1={plotLeft}
                x2={chartWidth - plotRight}
                y1={y}
                y2={y}
              />
              <text fill="#66756F" fontSize="12" textAnchor="end" x={plotLeft - 12} y={y + 4}>
                {compactCurrency.format(maxRevenue * fraction)}
              </text>
            </g>
          );
        })}
        {months.map((month, index) => {
          const barHeight = (month.revenue / maxRevenue) * plotHeight;
          const x = plotLeft + slotWidth * index + (slotWidth - barWidth) / 2;
          const y = plotBottom - barHeight;
          const label = getMonthLabel(month.month, includeYear);
          return (
            <g key={month.month}>
              <motion.rect
                animate={{ height: Math.max(0, barHeight), y }}
                className="revenue-chart-bar"
                fill="url(#revenue-bar-gradient)"
                initial={{ height: 0, y: plotBottom }}
                rx="8"
                transition={{ duration: 0.45, delay: index * 0.03, ease: "easeOut" }}
                width={barWidth}
                x={x}
              >
                <title>
                  {`${label}: omzet ${formatCurrency(month.revenue)}, ${month.transactionCount} transaksi, ${month.unitsSold} unit`}
                </title>
              </motion.rect>
              <text
                fill="#475954"
                fontSize="12"
                textAnchor="middle"
                x={x + barWidth / 2}
                y={plotBottom + 25}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
