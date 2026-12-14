import type { FormEvent } from "react";
import type { Medicine, SaleCartItem } from "../../../api";
import { Icon } from "../../../components/atoms/Icon";
import { formatCurrency } from "../../../format";
import { AUTO_REFRESH_INTERVAL_MS } from "../../../hooks/useAutoRefresh";

export type CartPanelProps = {
  medicines: Medicine[];
  knownMedicines: Map<string, Medicine>;
  cart: SaleCartItem[];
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
};

export function CartPanel({
  medicines,
  knownMedicines,
  cart,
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
}: CartPanelProps) {
  const normalizedSearch = catalogSearchInput.trim();
  const isSearchPending = normalizedSearch !== catalogSearch || isLoading;

  return (
    <div className="panel">
      <h3 className="panel-title">Pilih obat dan isi keranjang</h3>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={onCatalogSearchSubmit}>
        <label className="field-label min-w-48 flex-1">
          Cari obat
          <div className="relative">
            <input
              className="catalog-search-input field pr-9"
              onChange={(event) => onCatalogSearchInputChange(event.target.value)}
              placeholder="Ketik nama obat (langsung muncul, tahan typo)..."
              type="search"
              value={catalogSearchInput}
            />
            {catalogSearchInput ? (
              <button
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-variant transition hover:bg-light-surface-container-high"
                onClick={() => onCatalogSearchInputChange("")}
                type="button"
              >
                <Icon className="size-4" name="close" />
              </button>
            ) : null}
          </div>
        </label>
        <button className="button-secondary" disabled={isLoading} type="submit">
          Cari
        </button>
      </form>
      <p className="mt-2 flex items-center justify-end gap-1.5 text-xs text-light-on-surface-variant">
        <Icon className="size-3.5" name="refresh" />
        {catalogUpdatedAt
          ? `Sinkron otomatis · terakhir ${catalogUpdatedAt.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}`
          : `Sinkron otomatis setiap ${AUTO_REFRESH_INTERVAL_MS / 1000} detik`}
      </p>
      {normalizedSearch ? (
        <div
          aria-live="polite"
          className="mt-3 rounded-xl border border-light-outline-variant/60 bg-light-surface-container-low p-3"
        >
          {isSearchPending ? (
            <p className="text-sm text-light-on-surface-variant">
              Mencari obat untuk “{normalizedSearch}”...
            </p>
          ) : medicines.length === 0 ? (
            <p className="text-sm text-light-on-surface-variant">
              Tidak ada obat aktif yang cocok. Coba kata kunci lain atau hapus pencarian.
            </p>
          ) : (
            <>
              <p className="mb-2 text-xs font-semibold text-light-on-surface-variant">
                {catalogTotal} hasil ditemukan
              </p>
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {medicines.map((medicine) => (
                  <li key={medicine.id}>
                    <button
                      aria-pressed={medicineId === medicine.id}
                      className={
                        medicineId === medicine.id
                          ? "flex w-full items-center justify-between gap-3 rounded-lg bg-light-secondary-container px-3 py-2 text-left text-sm text-light-primary"
                          : "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-light-on-surface hover:bg-light-surface-container-high"
                      }
                      onClick={() => onMedicineChange(medicine.id)}
                      type="button"
                    >
                      <span className="font-medium">{medicine.name}</span>
                      <span className="shrink-0">{formatCurrency(medicine.sellingPrice)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto]"
        onSubmit={onAddToCart}
      >
        <label className="field-label">
          Obat
          <select
            className="field"
            disabled={isLoading || isSearchPending}
            onChange={(event) => onMedicineChange(event.target.value)}
            required
            value={medicineId}
          >
            <option value="">Pilih obat</option>
            {medicines.map((medicine) => (
              <option key={medicine.id} value={medicine.id}>
                {medicine.name} — {formatCurrency(medicine.sellingPrice)}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Jumlah
          <input
            className="field"
            max="100"
            min="1"
            onChange={(event) => onQtyChange(Number(event.target.value))}
            required
            type="number"
            value={qty}
          />
        </label>
        <button className="button-secondary self-end" disabled={!medicineId} type="submit">
          Tambah
        </button>
      </form>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
        <span>
          Halaman {catalogPage} · {catalogTotal} obat
        </span>
        <div className="flex gap-2">
          <button
            className="button-secondary"
            disabled={catalogPage <= 1 || isLoading}
            onClick={() => onCatalogPageChange(catalogPage - 1)}
            type="button"
          >
            Sebelumnya
          </button>
          <button
            className="button-secondary"
            disabled={catalogPage * catalogLimit >= catalogTotal || isLoading}
            onClick={() => onCatalogPageChange(catalogPage + 1)}
            type="button"
          >
            Berikutnya
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Obat</th>
              <th>Jumlah</th>
              <th>Harga</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cart.map((item) => {
              const medicine = knownMedicines.get(item.medicineId);
              return (
                <tr key={item.medicineId}>
                  <td className="font-semibold">{medicine?.name ?? "Obat tidak ditemukan"}</td>
                  <td>
                    <input
                      aria-label={`Jumlah ${medicine?.name ?? "obat"}`}
                      className="field w-20"
                      max="100"
                      min="1"
                      onChange={(event) => onUpdateQty(item.medicineId, Number(event.target.value))}
                      type="number"
                      value={item.qty}
                    />
                  </td>
                  <td>{formatCurrency(medicine?.sellingPrice ?? 0)}</td>
                  <td className="text-right">
                    <button
                      aria-label={`Hapus ${medicine?.name ?? "obat"} dari keranjang`}
                      className="text-sm font-semibold text-critical hover:opacity-80"
                      onClick={() => onRemoveFromCart(item.medicineId)}
                      type="button"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              );
            })}
            {cart.length === 0 ? (
              <tr>
                <td className="py-6 text-center text-light-on-surface-variant" colSpan={4}>
                  Keranjang masih kosong.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant/60 pt-4">
        <p className="text-sm text-light-on-surface-variant">
          {cart.length} jenis obat · total final dihitung backend
        </p>
        <form onSubmit={onValidate}>
          <button
            className="button-primary"
            disabled={cart.length === 0 || isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Memvalidasi..." : "Validasi keranjang"}
          </button>
        </form>
      </div>
    </div>
  );
}
