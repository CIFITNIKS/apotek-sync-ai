import { useCallback, useEffect, useState } from "react";
import { api, type AuditLog } from "../../api";
import { Icon } from "../../components/atoms/Icon";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";

const actionLabel: Record<string, string> = {
  LOGIN_SUCCESS: "Masuk",
  LOGIN_FAILED: "Gagal masuk",
  CATEGORY_CREATED: "Kategori dibuat",
  CATEGORY_UPDATED: "Kategori diubah",
  SUPPLIER_CREATED: "Pemasok dibuat",
  SUPPLIER_UPDATED: "Pemasok diubah",
  MEDICINE_CREATED: "Obat dibuat",
  MEDICINE_UPDATED: "Obat diubah",
  PRICE_CHANGED: "Harga diubah",
  RECEIPT_CREATED: "Penerimaan dicatat",
  SALE_CREATED: "Penjualan dicatat",
  STOCK_ADJUSTED: "Stok disesuaikan (opname)",
  REPORT_EXPORTED: "Laporan diunduh",
};

function formatTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function entityLabel(log: AuditLog) {
  const meta = (log.metadata || {}) as Record<string, unknown>;
  const name =
    (typeof meta.name === "string" && meta.name) ||
    (typeof meta.invoiceNo === "string" && meta.invoiceNo) ||
    (typeof meta.batchNumber === "string" && meta.batchNumber) ||
    "";
  const type = log.entityType ? log.entityType.replace("_", " ") : "";
  return [type, name].filter(Boolean).join(" · ");
}

export default function ActivityFeedCard({ token }: { token: string }) {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadActivity = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setLoading(true);
      }
      try {
        const result = await api.getAuditActivity(token, 10);
        setItems(result.items);
        setError("");
      } catch (loadError: unknown) {
        setError(loadError instanceof Error ? loadError.message : "Gagal memuat aktivitas.");
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [token],
  );

  useEffect(() => {
    void loadActivity(true);
  }, [loadActivity]);

  useAutoRefresh(() => (loading ? undefined : loadActivity(false)));

  return (
    <section className="panel">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-primary/10 text-light-primary">
          <Icon name="history" />
        </span>
        <div>
          <h3 className="panel-title">Aktivitas terakhir</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            Riwayat tindakan terbaru untuk audit dan transparansi.
          </p>
        </div>
      </div>
      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <div className="skeleton h-24 w-full" /> : null}
      {!loading && items.length === 0 ? (
        <p className="rounded-xl bg-light-surface-container-low p-4 text-sm text-light-on-surface-variant">
          Belum ada aktivitas tercatat.
        </p>
      ) : null}
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((log) => (
            <li
              key={log.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-light-outline-variant/50 bg-light-surface-container-low px-3 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <p className="font-semibold text-light-on-surface">
                  {actionLabel[log.action] ?? log.action}
                  {entityLabel(log) ? (
                    <span className="font-normal text-light-on-surface-variant">
                      {" "}
                      · {entityLabel(log)}
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-light-on-surface-variant">
                  {log.actorName ?? "Sistem"}
                  {log.reason ? ` — ${log.reason}` : ""}
                </p>
              </div>
              <time className="shrink-0 text-xs text-light-on-surface-variant">
                {formatTime(log.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
