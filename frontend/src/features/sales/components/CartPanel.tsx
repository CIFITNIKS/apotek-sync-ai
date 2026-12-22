import type { FormEvent } from "react";
import type { Medicine, PaymentMethod, SaleCartItem } from "../../../api";
import { Icon, type IconName } from "../../../components/atoms/Icon";
import { formatCurrency } from "../../../format";
import { AUTO_REFRESH_INTERVAL_MS } from "../../../hooks/useAutoRefresh";

export const PAYMENT_METHOD_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  detail: string;
  icon: IconName;
}> = [
  { value: "tunai", label: "Tunai", detail: "Uang kas", icon: "revenue" },
  { value: "qris", label: "QRIS", detail: "Scan QR", icon: "qrCode" },
  { value: "debit", label: "Debit", detail: "Kartu", icon: "creditCard" },
  { value: "transfer", label: "Transfer", detail: "Bank", icon: "landmark" },
];

export type CartPanelProps = {
  medicines: Medicine[];
  knownMedicines: Map<string, Medicine>;
  cart: SaleCartItem[];
  paymentMethod: PaymentMethod;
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
};

export function CartPanel({
  medicines,
  knownMedicines,
  cart,
  paymentMethod,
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
}: CartPanelProps) {
  const normalizedSearch = catalogSearchInput.trim();
  const cartQtyById = new Map(cart.map((item) => [item.medicineId, item.qty]));
  const estimatedTotal = cart.reduce((total, item) => {
    const price = knownMedicines.get(item.medicineId)?.sellingPrice ?? 0;
    return total + price * item.qty;
  }, 0);

  return (
    <div className="space-y-5">
      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
              <Icon name="medication" />
            </span>
            <div>
              <p className="eyebrow">Langkah 1</p>
              <h3 className="panel-title mt-2">Pilih obat</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Klik kartu obat untuk menambahkan 1 unit ke keranjang.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant/50 bg-light-surface-container-low px-3 py-1.5 text-[11px] font-medium text-light-on-surface-variant">
            <Icon className="size-3.5" name="refresh" />
            {catalogUpdatedAt
              ? `Diperbarui ${catalogUpdatedAt.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : `Sinkron tiap ${AUTO_REFRESH_INTERVAL_MS / 1000} detik`}
          </span>
        </div>

        <form className="mt-5 flex flex-wrap gap-2" onSubmit={onCatalogSearchSubmit}>
          <label className="field-label min-w-56 flex-1">
            <span className="sr-only">Cari obat</span>
            <div className="relative">
              <Icon
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-light-outline"
                name="search"
              />
              <input
                className="catalog-search-input field pl-10 pr-10"
                onChange={(event) => onCatalogSearchInputChange(event.target.value)}
                placeholder="Cari nama obat atau kategori..."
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

        {isLoading ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div className="skeleton h-32 w-full" key={item} />
            ))}
          </div>
        ) : null}

        {!isLoading && medicines.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-light-outline-variant bg-light-surface-container-low px-4 py-10 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-light-surface-container-high text-light-on-surface-variant">
              <Icon name="search" />
            </span>
            <p className="mt-3 text-sm font-semibold text-light-on-surface">
              {normalizedSearch
                ? `Tidak ada obat yang cocok dengan “${normalizedSearch}”`
                : "Belum ada obat aktif"}
            </p>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              Coba kata kunci lain atau hapus pencarian.
            </p>
          </div>
        ) : null}

        {!isLoading && medicines.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {medicines.map((medicine) => {
              const inCart = cartQtyById.get(medicine.id) ?? 0;
              const isPendingSearch = normalizedSearch !== catalogSearch;
              return (
                <button
                  aria-label={`Tambah ${medicine.name} ke keranjang`}
                  className={[
                    "group relative flex flex-col rounded-2xl border p-4 text-left transition duration-150",
                    inCart > 0
                      ? "border-light-primary/40 bg-light-secondary-container/70 ring-1 ring-light-primary/10 shadow-[0_12px_28px_rgba(13,90,80,0.12)]"
                      : "border-light-outline-variant/60 bg-light-surface-container-lowest hover:-translate-y-0.5 hover:border-light-primary/35 hover:bg-light-surface-container-low/60 hover:shadow-[0_16px_32px_rgba(13,90,80,0.11)]",
                    isPendingSearch ? "opacity-60" : "",
                  ].join(" ")}
                  disabled={isPendingSearch}
                  key={medicine.id}
                  onClick={() => onAddMedicine(medicine.id)}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
                      <Icon className="size-[18px]" name="medication" />
                    </span>
                    {inCart > 0 ? (
                      <span className="rounded-full bg-light-primary px-2 py-0.5 text-[10px] font-bold text-light-on-primary">
                        {inCart} di keranjang
                      </span>
                    ) : (
                      <span className="flex size-7 items-center justify-center rounded-full border border-light-outline-variant/70 text-light-on-surface-variant transition group-hover:border-light-primary group-hover:bg-light-primary group-hover:text-light-on-primary">
                        <Icon className="size-3.5" name="plus" />
                      </span>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm font-semibold leading-5 text-light-on-surface">
                    {medicine.name}
                  </p>
                  <p className="mt-1 text-[11px] text-light-on-surface-variant">
                    {medicine.categoryName} · {medicine.unit}
                  </p>
                  <p className="mt-auto pt-3 font-display text-[15px] font-bold text-light-primary">
                    {formatCurrency(medicine.sellingPrice)}
                  </p>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
          <span>
            Halaman {catalogPage} · {catalogTotal} obat aktif
          </span>
          <div className="flex gap-2">
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={catalogPage <= 1 || isLoading}
              onClick={() => onCatalogPageChange(catalogPage - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={catalogPage * catalogLimit >= catalogTotal || isLoading}
              onClick={() => onCatalogPageChange(catalogPage + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      <form className="panel" onSubmit={onValidate}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Langkah 2</p>
            <h3 className="panel-title mt-2">Keranjang</h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">
              {cart.length} jenis obat · total dihitung ulang oleh backend saat validasi.
            </p>
          </div>
          <span className="status-badge bg-light-surface-container-high text-light-on-surface">
            {cart.reduce((sum, item) => sum + item.qty, 0)} unit
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-light-outline-variant bg-light-surface-container-low px-4 py-8 text-center">
            <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-light-surface-container-high text-light-on-surface-variant">
              <Icon name="cart" />
            </span>
            <p className="mt-3 text-sm font-semibold text-light-on-surface">
              Keranjang masih kosong
            </p>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              Pilih obat dari kartu di atas untuk memulai transaksi.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-light-surface-container-high rounded-2xl border border-light-outline-variant/50">
            {cart.map((item) => {
              const medicine = knownMedicines.get(item.medicineId);
              const price = medicine?.sellingPrice ?? 0;
              return (
                <li className="flex flex-wrap items-center gap-3 p-3.5" key={item.medicineId}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-light-on-surface">
                      {medicine?.name ?? "Obat tidak ditemukan"}
                    </p>
                    <p className="mt-0.5 text-xs text-light-on-surface-variant">
                      {formatCurrency(price)} / {medicine?.unit ?? "unit"}
                    </p>
                  </div>
                  <div className="flex items-center rounded-xl border border-light-outline-variant/70 bg-light-surface-container-lowest">
                    <button
                      aria-label={`Kurangi ${medicine?.name ?? "obat"}`}
                      className="flex size-8 items-center justify-center text-light-on-surface-variant transition hover:text-light-primary disabled:opacity-40"
                      disabled={item.qty <= 1}
                      onClick={() => onUpdateQty(item.medicineId, item.qty - 1)}
                      type="button"
                    >
                      <Icon className="size-3.5" name="minus" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-light-on-surface">
                      {item.qty}
                    </span>
                    <button
                      aria-label={`Tambah ${medicine?.name ?? "obat"}`}
                      className="flex size-8 items-center justify-center text-light-on-surface-variant transition hover:text-light-primary disabled:opacity-40"
                      disabled={item.qty >= 100}
                      onClick={() => onUpdateQty(item.medicineId, item.qty + 1)}
                      type="button"
                    >
                      <Icon className="size-3.5" name="plus" />
                    </button>
                  </div>
                  <p className="w-24 text-right text-sm font-semibold text-light-on-surface">
                    {formatCurrency(price * item.qty)}
                  </p>
                  <button
                    aria-label={`Hapus ${medicine?.name ?? "obat"} dari keranjang`}
                    className="flex size-8 items-center justify-center rounded-full text-light-outline transition hover:bg-light-error-container hover:text-light-error"
                    onClick={() => onRemoveFromCart(item.medicineId)}
                    type="button"
                  >
                    <Icon className="size-4" name="close" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-label-lg text-light-on-surface">Metode pembayaran</p>
            <p className="text-[11px] text-light-on-surface-variant">
              Pilih satu metode sebelum validasi
            </p>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Metode pembayaran">
            {PAYMENT_METHOD_OPTIONS.map((option) => {
              const active = paymentMethod === option.value;
              return (
                <button
                  aria-pressed={active}
                  className={[
                    "relative flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition duration-150",
                    active
                      ? "border-light-primary bg-light-secondary-container text-light-primary shadow-[0_8px_20px_rgba(13,80,70,0.14)] ring-1 ring-light-primary/15"
                      : "border-light-outline-variant/70 bg-light-surface-container-lowest text-light-on-surface-variant hover:-translate-y-px hover:border-light-primary/40 hover:text-light-primary hover:shadow-[0_8px_18px_rgba(13,80,70,0.08)]",
                  ].join(" ")}
                  key={option.value}
                  onClick={() => onPaymentMethodChange(option.value)}
                  type="button"
                >
                  <span
                    className={[
                      "flex size-7 shrink-0 items-center justify-center rounded-lg",
                      active
                        ? "bg-light-primary text-light-on-primary"
                        : "bg-light-surface-container-low text-light-on-surface-variant",
                    ].join(" ")}
                  >
                    <Icon className="size-4" name={option.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{option.label}</span>
                    <span className="block text-[10px] opacity-70">{option.detail}</span>
                  </span>
                  {active ? <Icon className="size-3.5 shrink-0" name="check" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant/50 pt-4">
          <div>
            <p className="text-[11px] font-medium text-light-on-surface-variant">Estimasi total</p>
            <p className="font-display text-xl font-bold text-light-on-surface">
              {formatCurrency(estimatedTotal)}
            </p>
          </div>
          <button
            className="button-primary"
            disabled={cart.length === 0 || isSubmitting}
            type="submit"
          >
            <Icon className="size-4" name="check" />
            {isSubmitting ? "Memvalidasi..." : "Validasi keranjang"}
          </button>
        </div>
      </form>
    </div>
  );
}
