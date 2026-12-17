import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { api, type ExpiringBatch, type SalesSummary } from "../../api";
import { errorMessage, formatCurrency } from "../../format";
import { Icon } from "../../components/atoms/Icon";
import { StatCard } from "../../components/molecules/StatCard";
import { TiltCard } from "../../components/organisms/TiltCard";
import { AUTO_REFRESH_INTERVAL_MS, useAutoRefresh } from "../../hooks/useAutoRefresh";
import { RestockCard } from "./RestockCard";
import ActivityFeedCard from "./ActivityFeedCard";

function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const today = getLocalDateString();
const year = today.slice(0, 4);
const monthStart = `${today.slice(0, 7)}-01`;

export default function AdminDashboard({ token }: { token: string }) {
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [expiring, setExpiring] = useState<ExpiringBatch[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const loadDashboard = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setLoading(true);
      }
      const results = await Promise.allSettled([
        api.getSalesSummary(token, monthStart, today),
        api.listExpiringBatches(token, 30),
      ]);
      const failures: string[] = [];
      let updated = false;
      const [summaryResult, expiryResult] = results;

      if (summaryResult.status === "fulfilled") {
        setSummary(summaryResult.value);
        updated = true;
      } else {
        failures.push(errorMessage(summaryResult.reason));
      }
      if (expiryResult.status === "fulfilled") {
        setExpiring(expiryResult.value.items);
        updated = true;
      } else {
        failures.push(errorMessage(expiryResult.reason));
      }

      setError(failures.join(" · "));
      if (updated) {
        setLastUpdatedAt(new Date());
      }
      if (showLoading) {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  useAutoRefresh(() => (loading ? undefined : loadDashboard(false)));

  const expired = expiring.filter((b) => b.isExpired).length;

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <header>
        <p className="text-sm font-semibold text-light-primary">Dashboard Admin</p>
        <h2 className="mt-1 font-display text-headline-lg text-light-on-surface">
          Operasional hari ini
        </h2>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          Ringkasan bulan berjalan ({monthStart} s/d {today}). Data laba/HPP hanya untuk pemilik.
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
      </header>

      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TiltCard>
          <StatCard
            detail="Transaksi selesai bulan ini"
            icon="revenue"
            label="Omzet bulan ini"
            value={loading ? "..." : formatCurrency(summary?.revenue ?? 0)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail="Jumlah transaksi selesai"
            icon="receipt"
            iconClass="bg-accent/15 text-accent"
            label="Transaksi"
            value={
              loading
                ? "..."
                : new Intl.NumberFormat("id-ID").format(summary?.transactionCount ?? 0)
            }
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail="Unit obat terjual bulan ini"
            icon="inventory"
            iconClass="bg-light-tertiary-container/25 text-light-tertiary"
            label="Unit terjual"
            value={loading ? "..." : new Intl.NumberFormat("id-ID").format(summary?.unitsSold ?? 0)}
          />
        </TiltCard>
        <TiltCard>
          <StatCard
            detail={expired > 0 ? `${expired} sudah kedaluwarsa` : "Dalam 30 hari ke depan"}
            icon="alert"
            iconClass={
              expiring.length > 0 ? "bg-warning/15 text-warning" : "bg-success/15 text-success"
            }
            label="Perlu perhatian batch"
            value={loading ? "..." : String(expiring.length)}
          />
        </TiltCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <RestockCard token={token} />
        <ActivityFeedCard token={token} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr]">
        <section className="panel">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
              <Icon name="alert" />
            </span>
            <div>
              <h3 className="panel-title">Batch mendekati kedaluwarsa</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                30 hari ke depan, termasuk yang sudah lewat.
              </p>
            </div>
          </div>
          {loading ? <div className="skeleton h-24 w-full" /> : null}
          {!loading && expiring.length === 0 ? (
            <p className="rounded-xl bg-light-surface-container-low p-4 text-sm text-light-on-surface-variant">
              Tidak ada batch yang mendekati kedaluwarsa.
            </p>
          ) : null}
          {expiring.length > 0 ? (
            <ul className="space-y-2">
              {expiring.slice(0, 6).map((b) => (
                <li
                  className="flex items-center justify-between gap-3 rounded-xl border border-light-outline-variant/50 bg-light-surface-container-low px-3 py-2.5 text-sm"
                  key={b.id}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-light-on-surface">{b.medicineName}</p>
                    <p className="text-xs text-light-on-surface-variant">
                      Batch {b.batchNumber} · sisa {b.qtyOnHand}
                    </p>
                  </div>
                  <span
                    className={
                      b.isExpired
                        ? "rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700"
                        : "rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800"
                    }
                  >
                    {b.isExpired ? "Kedaluwarsa" : b.expiresOn}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {expiring.length > 6 ? (
            <p className="mt-3 text-xs text-light-on-surface-variant">
              +{expiring.length - 6} batch lain di menu Stok & Batch.
            </p>
          ) : null}
        </section>
      </div>
      <p className="text-xs text-light-on-surface-variant">
        Acuan tahun data: {year} (transaksi operasional).
      </p>
    </motion.section>
  );
}
