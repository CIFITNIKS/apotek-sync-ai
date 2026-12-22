import type { FormEvent } from "react";
import type { Medicine, PaymentMethod, SaleCartItem, ValidatedCart } from "../../../api";
import { CartPanel } from "../components/CartPanel";
import { TransactionSummary } from "../components/TransactionSummary";

export type PosViewProps = {
  medicines: Medicine[];
  knownMedicines: Map<string, Medicine>;
  cart: SaleCartItem[];
  paymentMethod: PaymentMethod;
  preview: ValidatedCart | null;
  catalogSearch: string;
  catalogSearchInput: string;
  catalogUpdatedAt: Date | null;
  catalogPage: number;
  catalogLimit: number;
  catalogTotal: number;
  isLoading: boolean;
  isSubmitting: boolean;
  onCatalogSearchInputChange: (value: string) => void;
  onCatalogSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCatalogPageChange: (page: number) => void;
  onAddMedicine: (medicineId: string) => void;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onUpdateQty: (medicineId: string, qty: number) => void;
  onRemoveFromCart: (medicineId: string) => void;
  onValidate: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSale: () => void;
};

export function PosView({
  medicines,
  knownMedicines,
  cart,
  paymentMethod,
  preview,
  catalogSearch,
  catalogSearchInput,
  catalogUpdatedAt,
  catalogPage,
  catalogLimit,
  catalogTotal,
  isLoading,
  isSubmitting,
  onCatalogSearchInputChange,
  onCatalogSearchSubmit,
  onCatalogPageChange,
  onAddMedicine,
  onPaymentMethodChange,
  onUpdateQty,
  onRemoveFromCart,
  onValidate,
  onSubmitSale,
}: PosViewProps) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <CartPanel
        cart={cart}
        catalogSearch={catalogSearch}
        catalogLimit={catalogLimit}
        catalogPage={catalogPage}
        catalogSearchInput={catalogSearchInput}
        catalogUpdatedAt={catalogUpdatedAt}
        catalogTotal={catalogTotal}
        isLoading={isLoading}
        isSubmitting={isSubmitting}
        knownMedicines={knownMedicines}
        medicines={medicines}
        onAddMedicine={onAddMedicine}
        onCatalogPageChange={onCatalogPageChange}
        onCatalogSearchInputChange={onCatalogSearchInputChange}
        onCatalogSearchSubmit={onCatalogSearchSubmit}
        onPaymentMethodChange={onPaymentMethodChange}
        onRemoveFromCart={onRemoveFromCart}
        onUpdateQty={onUpdateQty}
        onValidate={onValidate}
        paymentMethod={paymentMethod}
      />

      <aside className="space-y-5 xl:sticky xl:top-6">
        {preview ? (
          <TransactionSummary
            isSubmitting={isSubmitting}
            knownMedicines={knownMedicines}
            onSubmit={onSubmitSale}
            paymentMethod={paymentMethod}
            preview={preview}
          />
        ) : (
          <section className="panel">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
                <span className="font-display text-sm font-bold">01</span>
              </span>
              <div>
                <h3 className="panel-title">Alur transaksi</h3>
                <p className="mt-1 text-sm text-light-on-surface-variant">
                  Tiga langkah singkat agar tidak ada item terlewat.
                </p>
              </div>
            </div>
            <ol className="mt-5 space-y-4">
              {[
                ["Pilih obat", "Klik kartu obat untuk menambahkannya ke keranjang."],
                ["Cek & bayar", "Atur jumlah, pilih metode pembayaran, lalu validasi keranjang."],
                ["Cetak struk", "Simpan transaksi dan struk langsung siap dicetak."],
              ].map(([title, detail], index) => (
                <li className="flex gap-3" key={title}>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-light-surface-container-high text-[11px] font-bold text-light-primary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-light-on-surface">{title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-light-on-surface-variant">
                      {detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-xl bg-light-surface-container-low px-3.5 py-3 text-xs leading-5 text-light-on-surface-variant">
              Keranjang tetap tersimpan saat Anda berpindah ke tab Struk atau Riwayat.
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
