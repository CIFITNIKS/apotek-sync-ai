import { useState } from "react";
import { api, type SaleDetail, type SalesListResult } from "../../../api";
import { errorMessage, formatCurrency, formatDateTime } from "../../../format";

export type SalesHistoryViewProps = {
  token: string;
  salesResult: SalesListResult | null;
  salesPage: number;
  isLoading: boolean;
  onLoadPage: (page: number) => void;
};

export function SalesHistoryView({ token, salesResult, salesPage, isLoading, onLoadPage }: SalesHistoryViewProps) {
  const [detail, setDetail] = useState<SaleDetail | null>(null);
  const [err, setErr] = useState("");
  async function open(id: string) {
    setErr("");
    try { setDetail(await api.getSale(token, id)); } catch (e) { setErr(errorMessage(e)); }
  }
  return (
    <div className="panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="panel-title">Riwayat penjualan</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">Klik transaksi untuk lihat detail item. Harga modal/HPP tidak ditampilkan.</p>
        </div>
        <button className="button-secondary" onClick={() => onLoadPage(salesPage)} type="button">Perbarui transaksi</button>
      </div>
      {err ? <p className="notice-error mt-3" role="alert">{err}</p> : null}
      <div className="mt-5 overflow-x-auto">
        <table className="data-table">
          <thead><tr><th>No. transaksi</th><th>Waktu</th><th>Kasir</th><th>Status</th><th>Total</th></tr></thead>
          <tbody>
            {salesResult?.items.map((sale) => (
              <tr key={sale.id} className="cursor-pointer hover:bg-light-surface-container-low" onClick={() => void open(sale.id)}>
                <td className="font-semibold text-primary">{sale.invoiceNo}</td>
                <td className="whitespace-nowrap">{formatDateTime(sale.createdAt)}</td>
                <td>{sale.cashierName ?? "-"}</td>
                <td>{sale.status}</td>
                <td>{formatCurrency(sale.total)}</td>
              </tr>
            ))}
            {salesResult?.items.length === 0 ? (
              <tr><td className="py-6 text-center text-light-on-surface-variant" colSpan={5}>Belum ada transaksi.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {salesResult ? (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
          <span>Halaman {salesResult.page} ? {salesResult.total} transaksi</span>
          <div className="flex gap-2">
            <button className="button-secondary" disabled={salesResult.page <= 1 || isLoading} onClick={() => onLoadPage(salesPage - 1)} type="button">Sebelumnya</button>
            <button className="button-secondary" disabled={salesResult.page * salesResult.limit >= salesResult.total || isLoading} onClick={() => onLoadPage(salesPage + 1)} type="button">Berikutnya</button>
          </div>
        </div>
      ) : null}

      {detail ? (
        <div className="mt-5 rounded-xl border border-light-outline-variant/40 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="font-semibold">Detail transaksi: {detail.invoiceNo}</h4>
              <p className="text-sm text-light-on-surface-variant">{formatDateTime(detail.createdAt)} ? {detail.status} ? Total {formatCurrency(detail.total)}</p>
            </div>
            <button className="button-secondary" type="button" onClick={() => setDetail(null)}>Tutup</button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Obat</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
              <tbody>
                {detail.items.map((it, idx) => (
                  <tr key={idx}><td>{it.medicineName}</td><td>{it.qty} {it.unit}</td><td>{formatCurrency(it.unitPrice)}</td><td>{formatCurrency(it.subtotal)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
