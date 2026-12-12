import type { SaleReceipt } from "../../../api";
import { formatCurrency } from "../../../format";

export function ReceiptCard({ receipt, onNewSale }: { receipt: SaleReceipt; onNewSale?: () => void }) {
  return (
    <section
      aria-label="Struk penjualan"
      className="panel receipt-print mx-auto w-full max-w-md border-light-secondary-container shadow-md"
    >
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-2 flex size-9 items-center justify-center rounded-xl bg-light-primary text-sm font-bold text-white"
        >
          A
        </div>
        <p className="text-sm font-semibold text-light-primary">Apotek Gen Z</p>
        <h3 className="mt-1 panel-title">Struk penjualan</h3>
        <p className="mt-3 break-all text-xs text-light-on-surface-variant">
          No. {receipt.invoiceNo}
        </p>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          {new Intl.DateTimeFormat("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(receipt.createdAt))}
        </p>
      </div>

      <div className="mt-4 border-y border-dashed border-light-outline-variant py-3">
        <ul className="space-y-3">
          {receipt.items.map((item, index) => (
            <li className="text-sm" key={`${item.medicineId}-${index}`}>
              <p className="font-semibold">{item.medicineName}</p>
              <div className="mt-1 flex justify-between gap-3 text-light-on-surface-variant">
                <span>
                  {item.qty} {item.unit} × {formatCurrency(item.unitPrice)}
                </span>
                <span>{formatCurrency(item.subtotal)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex justify-between text-lg font-bold">
        <span>Total</span>
        <span>{formatCurrency(receipt.total)}</span>
      </div>
      <p className="mt-4 text-center text-sm text-light-on-surface-variant">Terima kasih telah berbelanja.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
        <button className="button-primary w-full" onClick={() => window.print()} type="button">
          Cetak struk
        </button>
        {onNewSale ? (
          <button className="button-secondary w-full" onClick={onNewSale} type="button">
            Transaksi baru
          </button>
        ) : null}
      </div>
    </section>
  );
}
