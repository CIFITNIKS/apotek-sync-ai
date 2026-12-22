import { Fragment, type FormEvent } from "react";
import type { Category, Medicine, PriceHistoryEntry, Supplier } from "../../../api";
import { formatCurrency } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";

export type MasterViewProps = {
  categories: Category[];
  suppliers: Supplier[];
  medicines: Medicine[];
  medicinePage: number;
  medicineLimit: number;
  medicineTotal: number;
  search: string;
  priceHistoryMedicineId: string | null;
  priceHistory: PriceHistoryEntry[];
  editingCategoryId: string | null;
  editingSupplierId: string | null;
  editingMedicineId: string | null;
  editingPriceFor: string | null;
  isLoading: boolean;
  isSubmitting: boolean;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onLoadPage: (page: number) => void;
  onSubmitCategory: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitCategoryUpdate: (event: FormEvent<HTMLFormElement>, categoryId: string) => void;
  onSubmitSupplier: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitSupplierUpdate: (event: FormEvent<HTMLFormElement>, supplierId: string) => void;
  onSubmitMedicine: (event: FormEvent<HTMLFormElement>) => void;
  onSubmitMedicineUpdate: (event: FormEvent<HTMLFormElement>, medicine: Medicine) => void;
  onSubmitPriceUpdate: (event: FormEvent<HTMLFormElement>, medicineId: string) => void;
  onTogglePriceHistory: (medicineId: string) => void;
  onEditCategory: (categoryId: string) => void;
  onEditSupplier: (supplierId: string) => void;
  onToggleEditMedicine: (medicineId: string) => void;
  onToggleEditPrice: (medicineId: string) => void;
  onCancelEditSupplier: () => void;
  onCancelEditMedicine: () => void;
};

export function MasterView({
  categories,
  suppliers,
  medicines,
  medicinePage,
  medicineLimit,
  medicineTotal,
  search,
  priceHistoryMedicineId,
  priceHistory,
  editingCategoryId,
  editingSupplierId,
  editingMedicineId,
  editingPriceFor,
  isLoading,
  isSubmitting,
  onSearchChange,
  onSearchSubmit,
  onLoadPage,
  onSubmitCategory,
  onSubmitCategoryUpdate,
  onSubmitSupplier,
  onSubmitSupplierUpdate,
  onSubmitMedicine,
  onSubmitMedicineUpdate,
  onSubmitPriceUpdate,
  onTogglePriceHistory,
  onEditCategory,
  onEditSupplier,
  onToggleEditMedicine,
  onToggleEditPrice,
  onCancelEditSupplier,
  onCancelEditMedicine,
}: MasterViewProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-3">
        <form className="panel space-y-4" onSubmit={onSubmitCategory}>
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
              <Icon className="size-4" name="tag" />
            </span>
            <div>
              <h3 className="panel-title">Tambah kategori</h3>
              <p className="mt-0.5 text-xs text-light-on-surface-variant">
                Kelompokkan obat agar mudah dicari.
              </p>
            </div>
          </div>
          <label className="field-label">
            Nama kategori
            <input
              className="field"
              maxLength={100}
              name="name"
              placeholder="Contoh: Analgesik"
              required
            />
          </label>
          <button className="button-primary w-full" disabled={isSubmitting} type="submit">
            <Icon className="size-4" name="plus" />
            Simpan kategori
          </button>
        </form>

        <form className="panel space-y-4" onSubmit={onSubmitSupplier}>
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-light-tertiary-container text-light-on-tertiary-container">
              <Icon className="size-4" name="store" />
            </span>
            <div>
              <h3 className="panel-title">Tambah pemasok</h3>
              <p className="mt-0.5 text-xs text-light-on-surface-variant">
                Digunakan saat mencatat penerimaan barang.
              </p>
            </div>
          </div>
          <label className="field-label">
            Nama pemasok
            <input
              className="field"
              maxLength={160}
              name="name"
              placeholder="Contoh: PT Sumber Sehat"
              required
            />
          </label>

          <button className="button-primary w-full" disabled={isSubmitting} type="submit">
            <Icon className="size-4" name="plus" />
            Simpan pemasok
          </button>
        </form>

        <form className="panel space-y-4" onSubmit={onSubmitMedicine}>
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-light-secondary-container text-light-primary">
              <Icon className="size-4" name="medication" />
            </span>
            <div>
              <h3 className="panel-title">Tambah obat</h3>
              <p className="mt-0.5 text-xs text-light-on-surface-variant">
                Obat baru langsung aktif untuk penjualan.
              </p>
            </div>
          </div>
          <label className="field-label">
            Nama obat
            <input
              className="field"
              maxLength={200}
              name="name"
              placeholder="Contoh: Paracetamol 500 mg"
              required
            />
          </label>
          <label className="field-label">
            Kategori
            <select className="field" name="categoryId" required>
              <option value="">Pilih kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field-label">
              Satuan
              <input className="field" maxLength={40} name="unit" placeholder="tablet" required />
            </label>
            <label className="field-label">
              Harga jual (Rp)
              <input
                className="field"
                min="0"
                name="sellingPrice"
                placeholder="0"
                required
                step="0.01"
                type="number"
              />
            </label>
          </div>

          <button
            className="button-primary w-full"
            disabled={isSubmitting || categories.length === 0}
            type="submit"
          >
            <Icon className="size-4" name="plus" />
            Simpan obat
          </button>
          {categories.length === 0 ? (
            <p className="text-xs text-warning">Tambahkan minimal satu kategori terlebih dahulu.</p>
          ) : null}
        </form>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="panel-title">Daftar kategori</h3>
            <span className="rounded-full bg-light-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-light-on-surface-variant">
              {categories.length} kategori
            </span>
          </div>
          <ul className="divide-y divide-light-outline-variant/40">
            {categories.map((category) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1"
                key={category.id}
              >
                {editingCategoryId === category.id ? (
                  <form
                    className="flex min-w-0 flex-1 flex-wrap gap-2"
                    onSubmit={(event) => onSubmitCategoryUpdate(event, category.id)}
                  >
                    <label className="sr-only" htmlFor={`category-${category.id}`}>
                      Nama kategori
                    </label>
                    <input
                      className="field min-w-40 flex-1"
                      defaultValue={category.name}
                      id={`category-${category.id}`}
                      maxLength={100}
                      name="name"
                      required
                    />
                    <button
                      className="button-primary px-3 py-2 text-xs"
                      disabled={isSubmitting}
                      type="submit"
                    >
                      Simpan
                    </button>
                    <button
                      className="button-secondary px-3 py-2 text-xs"
                      onClick={() => onEditCategory("")}
                      type="button"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="font-medium text-light-on-surface">{category.name}</span>
                    <button
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-light-primary transition hover:bg-light-secondary-container"
                      onClick={() => onEditCategory(category.id)}
                      type="button"
                    >
                      Ubah
                    </button>
                  </>
                )}
              </li>
            ))}
            {categories.length === 0 ? (
              <li className="py-4 text-sm text-light-on-surface-variant">Belum ada kategori.</li>
            ) : null}
          </ul>
          <p className="mt-3 text-xs text-light-on-surface-variant">
            Kategori yang sudah dipakai obat tidak dihapus agar riwayat tetap utuh.
          </p>
        </section>

        <section className="panel">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="panel-title">Daftar pemasok</h3>
            <span className="rounded-full bg-light-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-light-on-surface-variant">
              {suppliers.length} pemasok
            </span>
          </div>
          <ul className="divide-y divide-light-outline-variant/40">
            {suppliers.map((supplier) => (
              <li className="py-3 first:pt-1" key={supplier.id}>
                {editingSupplierId === supplier.id ? (
                  <form
                    className="space-y-3"
                    onSubmit={(event) => onSubmitSupplierUpdate(event, supplier.id)}
                  >
                    <label className="field-label">
                      Nama pemasok
                      <input
                        className="field"
                        defaultValue={supplier.name}
                        maxLength={160}
                        name="name"
                        required
                      />
                    </label>
                    <label className="check-label">
                      <input defaultChecked={supplier.isActive} name="isActive" type="checkbox" />
                      Aktif untuk penerimaan
                    </label>
                    <div className="flex gap-2">
                      <button
                        className="button-primary px-3 py-2 text-xs"
                        disabled={isSubmitting}
                        type="submit"
                      >
                        Simpan
                      </button>
                      <button
                        className="button-secondary px-3 py-2 text-xs"
                        onClick={onCancelEditSupplier}
                        type="button"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-light-on-surface">{supplier.name}</span>
                      <span
                        className={[
                          "status-badge",
                          supplier.isActive
                            ? "bg-success/10 text-success"
                            : "bg-light-surface-container-high text-light-on-surface-variant",
                        ].join(" ")}
                      >
                        {supplier.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </span>
                    <button
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-light-primary transition hover:bg-light-secondary-container"
                      onClick={() => onEditSupplier(supplier.id)}
                      type="button"
                    >
                      Ubah
                    </button>
                  </div>
                )}
              </li>
            ))}
            {suppliers.length === 0 ? (
              <li className="py-4 text-sm text-light-on-surface-variant">Belum ada pemasok.</li>
            ) : null}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
              <Icon name="medication" />
            </span>
            <div>
              <h3 className="panel-title">Daftar obat</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                {medicineTotal} obat · halaman {medicinePage}
              </p>
            </div>
          </div>
          <form className="flex w-full gap-2 sm:w-auto" onSubmit={onSearchSubmit}>
            <label className="sr-only" htmlFor="medicine-search">
              Cari obat
            </label>
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Icon
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-light-outline"
                name="search"
              />
              <input
                className="field w-full pl-10 pr-9"
                id="medicine-search"
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Cari nama atau kategori..."
                type="search"
                value={search}
              />
              {search ? (
                <button
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container-high"
                  onClick={() => onSearchChange("")}
                  type="button"
                >
                  <Icon className="size-3.5" name="close" />
                </button>
              ) : null}
            </div>
            <button className="button-secondary shrink-0" type="submit">
              Cari
            </button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Kategori</th>
                <th>Satuan</th>
                <th>Harga jual</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {medicines.map((medicine) => (
                <Fragment key={medicine.id}>
                  <tr>
                    <td className="font-semibold">{medicine.name}</td>
                    <td>{medicine.categoryName}</td>
                    <td>{medicine.unit}</td>
                    <td className="whitespace-nowrap font-semibold text-light-primary">
                      {formatCurrency(medicine.sellingPrice)}
                    </td>
                    <td>
                      <span
                        className={[
                          "status-badge",
                          medicine.isActive
                            ? "bg-success/10 text-success"
                            : "bg-light-surface-container-high text-light-on-surface-variant",
                        ].join(" ")}
                      >
                        {medicine.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1.5 whitespace-nowrap">
                        <button
                          className="rounded-full px-3 py-1.5 text-xs font-semibold text-light-primary transition hover:bg-light-secondary-container"
                          onClick={() => onToggleEditMedicine(medicine.id)}
                          type="button"
                        >
                          Ubah data
                        </button>
                        <button
                          className="rounded-full px-3 py-1.5 text-xs font-semibold text-light-primary transition hover:bg-light-secondary-container"
                          onClick={() => onToggleEditPrice(medicine.id)}
                          type="button"
                        >
                          Ubah harga
                        </button>
                        <button
                          className="rounded-full px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant transition hover:bg-light-surface-container-high hover:text-light-on-surface"
                          onClick={() => onTogglePriceHistory(medicine.id)}
                          type="button"
                        >
                          Riwayat
                        </button>
                      </div>
                    </td>
                  </tr>
                  {editingMedicineId === medicine.id ? (
                    <tr>
                      <td className="bg-light-surface-container-low" colSpan={6}>
                        <form
                          className="grid gap-3 py-1 sm:grid-cols-2"
                          onSubmit={(event) => onSubmitMedicineUpdate(event, medicine)}
                        >
                          <label className="field-label">
                            Nama obat
                            <input
                              className="field"
                              defaultValue={medicine.name}
                              maxLength={200}
                              name="name"
                              required
                            />
                          </label>
                          <label className="field-label">
                            Kategori
                            <select
                              className="field"
                              defaultValue={medicine.categoryId}
                              name="categoryId"
                              required
                            >
                              {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="field-label">
                            Satuan
                            <input
                              className="field"
                              defaultValue={medicine.unit}
                              maxLength={40}
                              name="unit"
                              required
                            />
                          </label>
                          <label className="field-label">
                            Harga jual (Rp)
                            <input
                              className="field"
                              defaultValue={medicine.sellingPrice}
                              min="0"
                              name="sellingPrice"
                              required
                              step="0.01"
                              type="number"
                            />
                          </label>
                          <label className="check-label">
                            <input
                              defaultChecked={medicine.isActive}
                              name="isActive"
                              type="checkbox"
                            />
                            Aktif untuk penjualan
                          </label>
                          <label className="field-label">
                            Alasan perubahan harga (wajib bila harga berubah)
                            <input className="field" maxLength={500} name="reason" />
                          </label>
                          <div className="flex gap-2 sm:col-span-2">
                            <button
                              className="button-primary"
                              disabled={isSubmitting}
                              type="submit"
                            >
                              <Icon className="size-4" name="check" />
                              Simpan perubahan
                            </button>
                            <button
                              className="button-secondary"
                              onClick={onCancelEditMedicine}
                              type="button"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  ) : null}
                  {editingPriceFor === medicine.id ? (
                    <tr>
                      <td className="bg-light-surface-container-low" colSpan={6}>
                        <form
                          className="grid gap-3 py-1 sm:grid-cols-[12rem_minmax(0,1fr)_auto]"
                          onSubmit={(event) => onSubmitPriceUpdate(event, medicine.id)}
                        >
                          <label className="field-label">
                            Harga baru (Rp)
                            <input
                              className="field"
                              defaultValue={medicine.sellingPrice}
                              min="0"
                              name="sellingPrice"
                              required
                              step="0.01"
                              type="number"
                            />
                          </label>
                          <label className="field-label">
                            Alasan perubahan
                            <input className="field" maxLength={500} name="reason" required />
                          </label>
                          <button
                            className="button-primary self-end"
                            disabled={isSubmitting}
                            type="submit"
                          >
                            <Icon className="size-4" name="check" />
                            Simpan harga
                          </button>
                        </form>
                        <div className="pb-2">
                          <button
                            className="button-secondary px-3 py-2 text-xs"
                            onClick={() => onToggleEditPrice(medicine.id)}
                            type="button"
                          >
                            Batal
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))}
              {medicines.length === 0 ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={6}>
                    Belum ada data obat.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
          <span>
            Halaman {medicinePage} · {medicineTotal} obat
          </span>
          <div className="flex gap-2">
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={medicinePage <= 1 || isLoading}
              onClick={() => onLoadPage(medicinePage - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={medicinePage * medicineLimit >= medicineTotal || isLoading}
              onClick={() => onLoadPage(medicinePage + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
        {priceHistoryMedicineId ? (
          <div className="mt-5 rounded-2xl border border-light-outline-variant/50 bg-light-surface-container-low p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-light-primary">
                  Riwayat harga
                </p>
                <h4 className="mt-1 text-title-md text-light-on-surface">
                  {medicines.find((item) => item.id === priceHistoryMedicineId)?.name}
                </h4>
              </div>
              <button
                aria-label="Tutup riwayat harga"
                className="button-secondary px-3 py-1.5 text-xs"
                onClick={() => onTogglePriceHistory(priceHistoryMedicineId)}
                type="button"
              >
                Tutup
              </button>
            </div>
            {priceHistory.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm">
                {priceHistory.map((entry) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-light-surface-container-lowest px-3 py-2.5"
                    key={entry.id}
                  >
                    <span className="text-light-on-surface">
                      {entry.oldPrice === null ? "Harga awal" : formatCurrency(entry.oldPrice)} →{" "}
                      <span className="font-semibold text-light-primary">
                        {formatCurrency(entry.newPrice)}
                      </span>
                      <span className="text-light-on-surface-variant">
                        {" "}
                        · {entry.reason ?? "Tanpa alasan"}
                      </span>
                    </span>
                    <time
                      className="text-xs text-light-on-surface-variant"
                      dateTime={entry.createdAt}
                    >
                      {new Date(entry.createdAt).toLocaleString("id-ID")}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-xl bg-light-surface-container-lowest p-3 text-sm text-light-on-surface-variant">
                Belum ada perubahan harga.
              </p>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
