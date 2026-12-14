import type { FormEvent } from "react";
import type { Medicine, SaleCartItem, ValidatedCart } from "../../../api";
import { CartPanel } from "../components/CartPanel";
import { TransactionSummary } from "../components/TransactionSummary";

export type PosViewProps = {
  medicines: Medicine[];
  knownMedicines: Map<string, Medicine>;
  cart: SaleCartItem[];
  preview: ValidatedCart | null;
  catalogSearch: string;
  catalogSearchInput: string;
  catalogUpdatedAt: Date | null;
  catalogPage: number;
  catalogLimit: number;
  catalogTotal: number;
  medicineId: string;
  qty: number;
  isLoading: boolean;
  isSubmitting: boolean;
  onCatalogSearchInputChange: (value: string) => void;
  onCatalogSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCatalogPageChange: (page: number) => void;
  onMedicineChange: (medicineId: string) => void;
  onQtyChange: (qty: number) => void;
  onAddToCart: (event: FormEvent<HTMLFormElement>) => void;
  onUpdateQty: (medicineId: string, qty: number) => void;
  onRemoveFromCart: (medicineId: string) => void;
  onValidate: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSale: () => void;
};

export function PosView({
  medicines,
  knownMedicines,
  cart,
  preview,
  catalogSearch,
  catalogSearchInput,
  catalogUpdatedAt,
  catalogPage,
  catalogLimit,
  catalogTotal,
  medicineId,
  qty,
  isLoading,
  isSubmitting,
  onCatalogSearchInputChange,
  onCatalogSearchSubmit,
  onCatalogPageChange,
  onMedicineChange,
  onQtyChange,
  onAddToCart,
  onUpdateQty,
  onRemoveFromCart,
  onValidate,
  onSubmitSale,
}: PosViewProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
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
        medicineId={medicineId}
        medicines={medicines}
        onAddToCart={onAddToCart}
        onCatalogPageChange={onCatalogPageChange}
        onCatalogSearchInputChange={onCatalogSearchInputChange}
        onCatalogSearchSubmit={onCatalogSearchSubmit}
        onMedicineChange={onMedicineChange}
        onQtyChange={onQtyChange}
        onRemoveFromCart={onRemoveFromCart}
        onUpdateQty={onUpdateQty}
        onValidate={onValidate}
        qty={qty}
      />

      <aside className="space-y-5">
        {preview ? (
          <TransactionSummary
            isSubmitting={isSubmitting}
            knownMedicines={knownMedicines}
            onSubmit={onSubmitSale}
            preview={preview}
          />
        ) : null}

        {!preview ? (
          <section className="panel border-dashed bg-light-surface-container-low">
            <h3 className="panel-title">Langkah transaksi</h3>
            <ol className="mt-4 space-y-3 text-sm text-light-on-surface-variant">
              <li>
                <span className="font-semibold text-light-on-surface">1.</span> Pilih obat dan
                jumlah, lalu tekan Tambah.
              </li>
              <li>
                <span className="font-semibold text-light-on-surface">2.</span> Tekan Validasi
                keranjang untuk memeriksa harga dan stok.
              </li>
              <li>
                <span className="font-semibold text-light-on-surface">3.</span> Simpan penjualan;
                stok diperbarui dan struk siap dicetak.
              </li>
            </ol>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
