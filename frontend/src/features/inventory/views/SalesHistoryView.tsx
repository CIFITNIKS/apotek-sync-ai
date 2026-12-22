import { useState } from "react";
import {
  api,
  type PaymentMethod,
  type SaleDetail,
  type SaleReceipt,
  type SalesListResult,
} from "../../../api";
import { errorMessage, formatCurrency, formatDateTime } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";

export type SalesHistoryViewProps = {
  token: string;
  salesResult: SalesListResult | null;
  salesPage: number;
  isLoading: boolean;
  onLoadPage: (page: number) => void;
  onShowReceipt?: (receipt: SaleReceipt) => void;
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  tunai: "Tunai",
  qris: "QRIS",
  debit: "Debit",
  transfer: "Transfer",
};

export function SalesHistoryView({
  token,
  salesResult,
  salesPage,
  isLoading,
  onLoadPage,
  onShowReceipt,
}: SalesHistoryViewProps) {
  const [detail, setDetail] = useState<SaleDetail | null>(null);
  const [err, setErr] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);

  function toReceipt(sale: SaleDetail): SaleReceipt {
    return {
      id: sale.id,
      invoiceNo: sale.invoiceNo,
      createdAt: sale.createdAt,
      status: "selesai",
      total: sale.total,
      isSynthetic: sale.isSynthetic,
      paymentMethod: sale.paymentMethod ?? "tunai",
      items: sale.items.map((item) => ({
        medicineId: item.medicineId,
        medicineName: item.medicineName,
        unit: item.unit,
        qty: item.qty,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
    };
  }

  async function open(id: string) {
    setErr("");
    setOpeningId(id);
    try {
      setDetail(await api.getSale(token, id));
    } catch (error: unknown) {
      setErr(errorMessage(error));
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
              <Icon name="history" />
            </span>
            <div>
              <h3 className="panel-title">Riwayat penjualan</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Klik transaksi untuk melihat detail item. Harga modal/HPP tidak ditampilkan.
              </p>
            </div>
          </div>
          <button
            className="button-secondary"
            disabled={isLoading}
            onClick={() => onLoadPage(salesPage)}
            type="button"
          >
            <Icon className="size-4" name="refresh" />
            Perbarui
          </button>
        </div>

        {err ? (
          <p className="notice-error mt-4" role="alert">
            {err}
          </p>
        ) : null}

        <div className="mt-5 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>No. transaksi</th>
                <th>Waktu</th>
                <th>Kasir</th>
                <th>Pembayaran</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && !salesResult ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={6}>
                    <span className="inline-flex items-center gap-2">
                      <Icon className="size-4 animate-spin" name="loader" />
                      Memuat riwayat transaksi...
                    </span>
                  </td>
                </tr>
              ) : null}
              {salesResult?.items.map((sale) => (
                <tr
                  className="cursor-pointer transition-colors hover:bg-light-surface-container-low"
                  key={sale.id}
                  onClick={() => void open(sale.id)}
                >
                  <td className="whitespace-nowrap font-semibold text-light-primary">
                    {sale.invoiceNo.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="whitespace-nowrap">{formatDateTime(sale.createdAt)}</td>
                  <td>{sale.cashierName ?? "-"}</td>
                  <td>
                    <span className="status-badge bg-light-secondary-container text-light-primary">
                      {sale.paymentMethod ? PAYMENT_LABELS[sale.paymentMethod] : "-"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={[
                        "status-badge",
                        sale.status === "selesai"
                          ? "bg-success/10 text-success"
                          : "bg-light-error-container text-light-on-error-container",
                      ].join(" ")}
                    >
                      {sale.status === "selesai" ? "Selesai" : "Dibatalkan"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-right font-semibold">
                    {formatCurrency(sale.total)}
                  </td>
                </tr>
              ))}
              {salesResult && !isLoading && salesResult.items.length === 0 ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={6}>
                    Belum ada transaksi.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {salesResult ? (
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
            <span>
              Halaman {salesResult.page} · {salesResult.total} transaksi
            </span>
            <div className="flex gap-2">
              <button
                className="button-secondary px-3 py-1.5 text-xs"
                disabled={salesResult.page <= 1 || isLoading}
                onClick={() => onLoadPage(salesPage - 1)}
                type="button"
              >
                Sebelumnya
              </button>
              <button
                className="button-secondary px-3 py-1.5 text-xs"
                disabled={salesResult.page * salesResult.limit >= salesResult.total || isLoading}
                onClick={() => onLoadPage(salesPage + 1)}
                type="button"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {detail ? (
        <section className="panel" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-light-primary">
                Detail transaksi
              </p>
              <h4 className="mt-1 break-all font-display text-lg font-bold text-light-on-surface">
                {detail.invoiceNo}
              </h4>
              <p className="mt-1 text-xs text-light-on-surface-variant">
                {formatDateTime(detail.createdAt)} ·{" "}
                {PAYMENT_LABELS[detail.paymentMethod ?? "tunai"]} · Total{" "}
                {formatCurrency(detail.total)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onShowReceipt && detail.status === "selesai" ? (
                <button
                  className="button-primary px-3.5 py-2 text-xs"
                  onClick={() => onShowReceipt(toReceipt(detail))}
                  type="button"
                >
                  <Icon className="size-4" name="receipt" />
                  Tampilkan struk
                </button>
              ) : null}
              <button
                aria-label="Tutup detail transaksi"
                className="button-secondary px-3 py-2"
                onClick={() => setDetail(null)}
                type="button"
              >
                <Icon className="size-4" name="close" />
              </button>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obat</th>
                  <th>Qty</th>
                  <th>Harga</th>
                  <th className="text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detail.items.map((item, index) => (
                  <tr key={index}>
                    <td className="font-medium">{item.medicineName}</td>
                    <td>
                      {item.qty} {item.unit}
                    </td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td className="text-right font-semibold">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {openingId ? (
        <p className="text-xs text-light-on-surface-variant" role="status">
          Memuat detail transaksi...
        </p>
      ) : null}
    </div>
  );
}
