import { useEffect, useState, type FormEvent } from "react";
import { api, type SalesSummary } from "../../api";
import { errorMessage, formatCurrency } from "../../format";

interface DateRange {
  from: string;
  to: string;
}

function getCurrentMonthRange(): DateRange {
  const today = new Date();
  const to = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  return { from: `${to.slice(0, 7)}-01`, to };
}

const dataSourceLabels: Record<SalesSummary["dataSource"], string> = {
  synthetic: "Data sintetis",
  operational: "Data operasional",
  mixed: "Campuran data sintetis dan operasional",
  empty: "Belum ada transaksi",
};

const percentageFormatter = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 2,
});

export default function OwnerDashboard({ token }: { token: string }) {
  const initialRange = getCurrentMonthRange();
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [appliedRange, setAppliedRange] = useState(initialRange);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError("");
    setSummary(null);

    api
      .getSalesSummary(token, appliedRange.from, appliedRange.to)
      .then((result) => {
        if (isCurrent) {
          setSummary(result);
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent) {
          setError(errorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [appliedRange, token]);

  function submitRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (from > to) {
      setError("Tanggal akhir harus sama dengan atau setelah tanggal awal.");
      return;
    }
    setAppliedRange({ from, to });
  }

  const metrics = [
    { label: "Omzet", value: summary ? formatCurrency(summary.revenue) : "—" },
    { label: "Harga pokok penjualan", value: summary ? formatCurrency(summary.cogs) : "—" },
    { label: "Laba kotor", value: summary ? formatCurrency(summary.grossProfit) : "—" },
    {
      label: "Margin kotor",
      value: summary?.grossMargin == null ? "—" : percentageFormatter.format(summary.grossMargin),
    },
    { label: "Transaksi selesai", value: summary?.transactionCount.toLocaleString("id-ID") ?? "—" },
    { label: "Unit terjual", value: summary?.unitsSold.toLocaleString("id-ID") ?? "—" },
  ];

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold text-emerald-700">Ringkasan pemilik</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">Dashboard penjualan</h2>
        <p className="mt-2 text-sm text-slate-600">
          Pantau omzet, harga pokok, laba kotor, dan aktivitas transaksi pada periode yang dipilih.
        </p>
      </div>

      <form className="panel mb-5 flex flex-wrap items-end gap-4" onSubmit={submitRange}>
        <label className="field-label">
          Dari tanggal
          <input
            className="field"
            onChange={(event) => setFrom(event.target.value)}
            required
            type="date"
            value={from}
          />
        </label>
        <label className="field-label">
          Sampai tanggal
          <input
            className="field"
            onChange={(event) => setTo(event.target.value)}
            required
            type="date"
            value={to}
          />
        </label>
        <button className="button-primary" disabled={isLoading} type="submit">
          Tampilkan laporan
        </button>
      </form>

      {error ? (
        <p className="notice-error mb-5" role="alert">
          {error}
        </p>
      ) : null}
      {isLoading ? <p className="mb-5 text-sm text-slate-500">Memuat ringkasan...</p> : null}
      {summary ? (
        <p className="mb-4 text-sm text-slate-500" role="status">
          Sumber data: {dataSourceLabels[summary.dataSource]}
          {summary.dataSource === "synthetic" || summary.dataSource === "mixed"
            ? ". Angka sintetis bukan data aktual apotek."
            : "."}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => (
          <article className="panel" key={metric.label}>
            <p className="text-sm font-medium text-slate-500">{metric.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{metric.value}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
