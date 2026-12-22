import { useEffect, useState } from "react";
import { api, type AuditLog } from "../../../api";
import { errorMessage, formatDateTime } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";
import { useRealtimeRefresh } from "../../../hooks/useRealtimeUpdates";

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "Login berhasil",
  LOGIN_FAILED: "Login gagal",
  LOGOUT: "Logout",
  CATEGORY_CREATED: "Kategori dibuat",
  CATEGORY_UPDATED: "Kategori diubah",
  SUPPLIER_CREATED: "Pemasok dibuat",
  SUPPLIER_UPDATED: "Pemasok diubah",
  MEDICINE_CREATED: "Obat dibuat",
  MEDICINE_UPDATED: "Obat diubah",
  MEDICINE_PRICE_UPDATED: "Harga diubah",
  GOODS_RECEIPT_CREATED: "Penerimaan dicatat",
  STOCK_ADJUSTED: "Stok disesuaikan (opname)",
  BATCH_EXPIRY_UPDATED: "Expiry batch diubah",
  SALE_CREATED: "Penjualan dicatat",
  REPORT_EXPORTED: "Laporan diekspor",
  EXPORT_REPORT: "Laporan diekspor",
};

function auditTone(action: string): string {
  if (action.includes("FAILED") || action.includes("LOGIN")) {
    return "bg-light-error-container text-light-on-error-container";
  }
  if (action.includes("PRICE") || action.includes("EXPIRY") || action.includes("ADJUSTED")) {
    return "bg-light-tertiary-container text-light-on-tertiary-container";
  }
  if (action.includes("CREATED") || action.includes("SUCCESS")) {
    return "bg-success/10 text-success";
  }
  return "bg-light-secondary-container text-light-primary";
}

export function AuditLogView({ token }: { token: string }) {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const limit = 20;

  async function load(p = page, filters = { action, from, to }) {
    setLoading(true);
    setError("");
    try {
      const r = await api.listAuditLogs(token, {
        page: p,
        limit,
        action: filters.action || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
      });
      setItems(r.items);
      setTotal(r.total);
      setPage(r.page);
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }
  useRealtimeRefresh(() => load(page));
  useEffect(() => {
    void load(1);
  }, []);

  const detailText = (log: AuditLog) => {
    if (log.reason) return log.reason;
    if (log.metadata && Object.keys(log.metadata).length > 0) return JSON.stringify(log.metadata);
    return "-";
  };

  return (
    <section className="panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Icon name="shield" />
          </span>
          <div>
            <h3 className="panel-title">Riwayat aktivitas (audit)</h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">
              Siapa melakukan apa, kapan, dan alasannya.
            </p>
          </div>
        </div>
        <button
          className="button-secondary"
          disabled={loading}
          onClick={() => void load(page)}
          type="button"
        >
          <Icon className="size-4" name="refresh" />
          Muat ulang
        </button>
      </div>

      <form
        className="mt-5 grid gap-3 rounded-2xl border border-light-outline-variant/50 bg-light-surface-container-low p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void load(1);
        }}
      >
        <label className="field-label">
          Aksi
          <select
            className="field"
            onChange={(event) => setAction(event.target.value)}
            value={action}
          >
            <option value="">Semua aksi</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Dari
          <input
            className="field"
            onChange={(event) => setFrom(event.target.value)}
            type="date"
            value={from}
          />
        </label>
        <label className="field-label">
          Sampai
          <input
            className="field"
            onChange={(event) => setTo(event.target.value)}
            type="date"
            value={to}
          />
        </label>
        <div className="flex items-end gap-2">
          <button className="button-primary" disabled={loading} type="submit">
            Terapkan
          </button>
          <button
            className="button-secondary"
            onClick={() => {
              setAction("");
              setFrom("");
              setTo("");
              void load(1, { action: "", from: "", to: "" });
            }}
            type="button"
          >
            Reset
          </button>
        </div>
      </form>

      {error ? (
        <p className="notice-error mt-4" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Pengguna</th>
              <th>Aksi</th>
              <th>Entitas</th>
              <th>Alasan / detail</th>
            </tr>
          </thead>
          <tbody>
            {items.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                <td>
                  {log.actorName ?? log.actorId ?? (
                    <span className="text-light-on-surface-variant">Sistem</span>
                  )}
                </td>
                <td>
                  <span className={`status-badge ${auditTone(log.action)}`}>
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                </td>
                <td>
                  <span className="font-medium">{log.entityType ?? "-"}</span>
                  {log.entityId ? (
                    <span className="text-light-on-surface-variant">
                      {" "}
                      #{log.entityId.slice(0, 8)}
                    </span>
                  ) : null}
                </td>
                <td className="max-w-[28rem]">
                  <p className="truncate text-light-on-surface-variant" title={detailText(log)}>
                    {detailText(log)}
                  </p>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 ? (
              <tr>
                <td className="py-10 text-center text-light-on-surface-variant" colSpan={5}>
                  Belum ada aktivitas untuk filter ini.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
        <span>
          Halaman {page} · {total} catatan
        </span>
        <div className="flex gap-2">
          <button
            className="button-secondary px-3 py-1.5 text-xs"
            disabled={page <= 1 || loading}
            onClick={() => void load(page - 1)}
            type="button"
          >
            Sebelumnya
          </button>
          <button
            className="button-secondary px-3 py-1.5 text-xs"
            disabled={page * limit >= total || loading}
            onClick={() => void load(page + 1)}
            type="button"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  );
}
