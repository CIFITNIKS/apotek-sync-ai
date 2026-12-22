import type { SaleReceipt } from "../../../api";
import { formatCurrency } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";
import { PAYMENT_METHOD_OPTIONS } from "./CartPanel";

const PAYMENT_LABELS: Record<string, string> = {
  tunai: "Tunai",
  qris: "QRIS",
  debit: "Debit",
  transfer: "Transfer",
};

export function ReceiptCard({
  receipt,
  onNewSale,
}: {
  receipt: SaleReceipt;
  onNewSale?: () => void;
}) {
  const paymentMethod = receipt.paymentMethod ?? "tunai";
  const paymentOption = PAYMENT_METHOD_OPTIONS.find((option) => option.value === paymentMethod);

  return (
    <section
      aria-label="Struk penjualan"
      className="panel receipt-print mx-auto w-full max-w-md border-light-primary/15 shadow-[0_24px_60px_rgba(13,90,80,0.12)]"
    >
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-light-primary font-display text-base font-bold text-white shadow-[0_8px_20px_rgba(13,90,80,0.25)]"
        >
          A
        </div>
        <p className="mt-3 font-display text-base font-bold text-light-primary">Apotek Gen Z</p>
        <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-light-on-surface-variant">
          Struk penjualan
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-light-on-surface-variant">
          <span className="break-all font-semibold text-light-on-surface">{receipt.invoiceNo}</span>
          <span aria-hidden="true">·</span>
          <span>
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(receipt.createdAt))}
          </span>
        </div>
      </div>

      <div className="mt-5 border-y border-dashed border-light-outline-variant py-4">
        <ul className="space-y-3">
          {receipt.items.map((item, index) => (
            <li className="text-sm" key={`${item.medicineId}-${index}`}>
              <p className="font-semibold text-light-on-surface">{item.medicineName}</p>
              <div className="mt-1 flex justify-between gap-3 text-xs text-light-on-surface-variant">
                <span>
                  {item.qty} {item.unit} × {formatCurrency(item.unitPrice)}
                </span>
                <span className="font-semibold text-light-on-surface">
                  {formatCurrency(item.subtotal)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs text-light-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <Icon className="size-3.5 text-light-primary" name={paymentOption?.icon ?? "revenue"} />
            Pembayaran
          </span>
          <span className="font-semibold text-light-on-surface">
            {PAYMENT_LABELS[paymentMethod] ?? paymentMethod}
          </span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="font-semibold text-light-on-surface">Total</span>
          <span className="font-display text-2xl font-bold text-light-primary">
            {formatCurrency(receipt.total)}
          </span>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-light-on-surface-variant">
        Terima kasih telah berbelanja. Semoga lekas sembuh.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2 print:hidden">
        <button className="button-primary w-full" onClick={() => window.print()} type="button">
          <Icon className="size-4" name="print" />
          Cetak struk
        </button>
        {onNewSale ? (
          <button className="button-secondary w-full" onClick={onNewSale} type="button">
            <Icon className="size-4" name="plus" />
            Transaksi baru
          </button>
        ) : null}
      </div>
    </section>
  );
}
