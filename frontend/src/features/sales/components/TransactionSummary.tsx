import type { Medicine, ValidatedCart } from "../../../api";
import { formatCurrency } from "../../../format";

export type TransactionSummaryProps = {
  preview: ValidatedCart;
  knownMedicines: Map<string, Medicine>;
  isSubmitting: boolean;
  onSubmit: () => void;
};

export function TransactionSummary({
  preview,
  knownMedicines,
  isSubmitting,
  onSubmit,
}: TransactionSummaryProps) {
  return (
    <section className="panel">
      <h3 className="panel-title">Periksa total transaksi</h3>
      <ul className="mt-4 space-y-3">
        {preview.items.map((item) => (
          <li className="flex justify-between gap-3 text-sm" key={item.medicineId}>
            <span>
              {knownMedicines.get(item.medicineId)?.name ?? "Obat"} × {item.qty}
            </span>
            <span className="font-semibold">{formatCurrency(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between border-t border-light-outline-variant/60 pt-4">
        <span className="font-semibold">Total</span>
        <span className="text-lg font-bold">{formatCurrency(preview.total)}</span>
      </div>
      <button
        className="button-primary mt-5 w-full"
        disabled={isSubmitting}
        onClick={onSubmit}
        type="button"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan penjualan"}
      </button>
      <p className="mt-3 text-xs leading-5 text-light-on-surface-variant">
        Jika request gagal karena koneksi, coba lagi tanpa mengubah keranjang agar Idempotency-Key
        tetap sama.
      </p>
    </section>
  );
}
