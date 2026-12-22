import type { Medicine, PaymentMethod, ValidatedCart } from "../../../api";
import { formatCurrency } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";
import { PAYMENT_METHOD_OPTIONS } from "./CartPanel";

export type TransactionSummaryProps = {
  preview: ValidatedCart;
  knownMedicines: Map<string, Medicine>;
  paymentMethod: PaymentMethod;
  isSubmitting: boolean;
  onSubmit: () => void;
};

export function TransactionSummary({
  preview,
  knownMedicines,
  paymentMethod,
  isSubmitting,
  onSubmit,
}: TransactionSummaryProps) {
  const paymentOption =
    PAYMENT_METHOD_OPTIONS.find((option) => option.value === paymentMethod) ??
    PAYMENT_METHOD_OPTIONS[0];
  const totalUnits = preview.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <section className="panel border-light-primary/20">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
          <Icon name="receipt" />
        </span>
        <div>
          <h3 className="panel-title">Periksa total transaksi</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">
            {preview.items.length} jenis obat · {totalUnits} unit
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {preview.items.map((item) => (
          <li className="flex items-start justify-between gap-3 text-sm" key={item.medicineId}>
            <span className="min-w-0">
              <span className="block truncate font-medium text-light-on-surface">
                {knownMedicines.get(item.medicineId)?.name ?? "Obat"}
              </span>
              <span className="text-xs text-light-on-surface-variant">
                {item.qty} × {formatCurrency(item.unitPrice)}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-light-on-surface">
              {formatCurrency(item.subtotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-light-surface-container-low px-3.5 py-3">
        <span className="flex items-center gap-2 text-xs font-medium text-light-on-surface-variant">
          <Icon className="size-4 text-light-primary" name={paymentOption.icon} />
          Metode pembayaran
        </span>
        <span className="text-sm font-semibold text-light-on-surface">{paymentOption.label}</span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-light-outline-variant/60 pt-4">
        <span className="font-semibold text-light-on-surface">Total</span>
        <span className="font-display text-2xl font-bold text-light-primary">
          {formatCurrency(preview.total)}
        </span>
      </div>

      <button
        className="button-primary mt-5 w-full"
        disabled={isSubmitting}
        onClick={onSubmit}
        type="button"
      >
        <Icon className="size-4" name="print" />
        {isSubmitting ? "Menyimpan..." : "Simpan & cetak struk"}
      </button>
      <p className="mt-3 text-xs leading-5 text-light-on-surface-variant">
        Jika request gagal karena koneksi, coba lagi tanpa mengubah keranjang agar idempotensi
        transaksi tetap terjaga.
      </p>
    </section>
  );
}
