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
          <section className="panel hero-surface">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary shadow-[0_10px_22px_rgba(13,90,80,0.24)]">
                <span className="font-display text-sm font-bold">01</span>
              </span>
              <div>
                <p className="eyebrow">Langkah 1–3</p>
                <h3 className="panel-title mt-2">Alur transaksi</h3>
                <p className="mt-1 text-sm text-light-on-surface-variant">
                  Tiga langkah singkat agar tidak ada item terlewat.
                </p>
              </div>
            </div>
            <ol className="mt-5 space-y-3">
              {[
                ["Pilih obat", "Klik kartu obat untuk menambahkannya ke keranjang."],
                ["Cek & bayar", "Atur jumlah, pilih metode pembayaran, lalu validasi keranjang."],
                ["Cetak struk", "Simpan transaksi dan struk langsung siap dicetak."],
              ].map(([title, detail], index) => (
                <li
                  className="flex gap-3 rounded-xl border border-light-outline-variant/45 bg-light-surface-container-lowest/80 p-3 shadow-[0_6px_18px_rgba(13,80,70,0.05)]"
                  key={title}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-light-secondary-container text-[11px] font-bold text-light-primary ring-1 ring-light-primary/15">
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
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-light-primary/10 bg-light-secondary-container/60 px-3.5 py-3 text-xs leading-5 text-light-on-secondary-container">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-primary shadow-sm">
                <span className="text-[10px] font-bold">i</span>
              </span>
              Keranjang dan struk terakhir tetap tersimpan saat Anda berpindah tab atau memuat
              ulang halaman.
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
