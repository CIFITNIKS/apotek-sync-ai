import type { SalesListResult } from "../../../api";
import { formatCurrency } from "../../../format";

export type SalesHistoryViewProps = {
  salesResult: SalesListResult | null;
  salesPage: number;
  isLoading: boolean;
  onLoadPage: (page: number) => void;
};

export function SalesHistoryView({
  salesResult,
  salesPage,
  isLoading,
  onLoadPage,
}: SalesHistoryViewProps) {
  return (
    <div className="panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="panel-title">Riwayat penjualan</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            Transaksi kasir yang tersimpan; harga modal dan HPP tidak ditampilkan.
          </p>
        </div>
        <button className="button-secondary" onClick={() => onLoadPage(salesPage)} type="button">
          Perbarui transaksi
        </button>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. transaksi</th>
              <th>Waktu</th>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {salesResult?.items.map((sale) => (
              <tr key={sale.id}>
                <td className="font-semibold">
                  {sale.invoiceNo}
                  {sale.isSynthetic ? <span className="ml-2 status-badge">SINTETIS</span> : null}
                </td>
                <td>
                  {new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(sale.createdAt))}
                </td>
                <td>{sale.status}</td>
                <td>{formatCurrency(sale.total)}</td>
              </tr>
            ))}
            {salesResult?.items.length === 0 ? (
              <tr>
                <td className="py-6 text-center text-light-on-surface-variant" colSpan={4}>
                  Belum ada transaksi.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {salesResult ? (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
          <span>
            Halaman {salesResult.page} · {salesResult.total} transaksi
          </span>
          <div className="flex gap-2">
            <button
              className="button-secondary"
              disabled={salesResult.page <= 1 || isLoading}
              onClick={() => onLoadPage(salesPage - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button-secondary"
              disabled={salesResult.page * salesResult.limit >= salesResult.total || isLoading}
              onClick={() => onLoadPage(salesPage + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
