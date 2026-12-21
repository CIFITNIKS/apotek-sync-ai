import { Fragment, type FormEvent } from "react";
import type { Category, Medicine, PriceHistoryEntry, Supplier } from "../../../api";
import { formatCurrency } from "../../../format";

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
      <div className="grid gap-5 lg:grid-cols-3">
        <form className="panel space-y-4" onSubmit={onSubmitCategory}>
          <h3 className="panel-title">Tambah kategori</h3>
          <label className="field-label">
            Nama kategori
            <input className="field" maxLength={100} name="name" required />
          </label>
          <button className="button-primary" disabled={isSubmitting} type="submit">
            Simpan kategori
          </button>
        </form>

        <form className="panel space-y-4" onSubmit={onSubmitSupplier}>
          <h3 className="panel-title">Tambah pemasok</h3>
          <label className="field-label">
            Nama pemasok
            <input className="field" maxLength={160} name="name" required />
          </label>

          <button className="button-primary" disabled={isSubmitting} type="submit">
            Simpan pemasok
          </button>
        </form>

        <form className="panel space-y-4" onSubmit={onSubmitMedicine}>
          <h3 className="panel-title">Tambah obat</h3>
          <label className="field-label">
            Nama
            <input className="field" maxLength={200} name="name" required />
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
                required
                step="0.01"
                type="number"
              />
            </label>
          </div>

          <button
            className="button-primary"
            disabled={isSubmitting || categories.length === 0}
            type="submit"
          >
            Simpan obat
          </button>
        </form>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel">
          <h3 className="panel-title">Daftar kategori</h3>
          <ul className="mt-4 space-y-3">
            {categories.map((category) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 pb-3"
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
                    <button className="button-primary" disabled={isSubmitting} type="submit">
                      Simpan
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="font-medium">{category.name}</span>
                    <button
                      className="text-sm font-semibold text-light-primary"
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
              <li className="text-sm text-light-on-surface-variant">Belum ada kategori.</li>
            ) : null}
          </ul>
          <p className="mt-3 text-xs text-light-on-surface-variant">
            Kategori yang sudah dipakai obat tidak dihapus agar riwayat tetap utuh.
          </p>
        </section>

        <section className="panel">
          <h3 className="panel-title">Daftar pemasok</h3>
          <ul className="mt-4 space-y-3">
            {suppliers.map((supplier) => (
              <li className="border-b border-light-outline-variant/60 pb-3" key={supplier.id}>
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
                      <button className="button-primary" disabled={isSubmitting} type="submit">
                        Simpan
                      </button>
                      <button
                        className="button-secondary"
                        onClick={onCancelEditSupplier}
                        type="button"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      <span className="font-medium">{supplier.name}</span>
                      <span className="ml-2 text-xs text-light-on-surface-variant">
                        {supplier.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </span>
                    <button
                      className="text-sm font-semibold text-light-primary"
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
              <li className="text-sm text-light-on-surface-variant">Belum ada pemasok.</li>
            ) : null}
          </ul>
        </section>
      </div>

      <div className="panel">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="panel-title">Daftar obat</h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">{medicineTotal} hasil</p>
          </div>
          <form className="flex w-full gap-2 sm:w-auto" onSubmit={onSearchSubmit}>
            <label className="sr-only" htmlFor="medicine-search">
              Cari obat
            </label>
            <div className="relative min-w-0 sm:w-72">
              <input
                className="field w-full pr-9"
                id="medicine-search"
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Ketik nama/kategori (langsung muncul)..."
                type="search"
                value={search}
              />
              {search ? (
                <button aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs text-light-on-surface-variant hover:bg-light-surface-container-high" onClick={() => onSearchChange("")} type="button">
                  ?
                </button>
              ) : null}
            </div>
            <button className="button-secondary shrink-0" type="submit">Cari</button>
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
                    <td>{formatCurrency(medicine.sellingPrice)}</td>
                    <td>{medicine.isActive ? "Aktif" : "Nonaktif"}</td>
                    <td>
                      <div className="flex gap-2 whitespace-nowrap">
                        <button
                          className="text-sm font-semibold text-light-primary hover:opacity-80"
                          onClick={() => onToggleEditMedicine(medicine.id)}
                          type="button"
                        >
                          Ubah data
                        </button>
                        <button
                          className="text-sm font-semibold text-light-primary hover:opacity-80"
                          onClick={() => onToggleEditPrice(medicine.id)}
                          type="button"
                        >
                          Ubah harga
                        </button>
                        <button
                          className="text-sm font-semibold text-light-on-surface-variant hover:text-light-on-surface"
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
                          className="grid gap-3 sm:grid-cols-2"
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
                          className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto]"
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
                            Simpan harga
                          </button>
                        </form>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))}
              {medicines.length === 0 ? (
                <tr>
                  <td className="py-6 text-center text-light-on-surface-variant" colSpan={6}>
                    Belum ada data obat.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
          <span>
            Halaman {medicinePage} · {medicineTotal} obat
          </span>
          <div className="flex gap-2">
            <button
              className="button-secondary"
              disabled={medicinePage <= 1 || isLoading}
              onClick={() => onLoadPage(medicinePage - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button-secondary"
              disabled={medicinePage * medicineLimit >= medicineTotal || isLoading}
              onClick={() => onLoadPage(medicinePage + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
        {priceHistoryMedicineId ? (
          <div className="mt-5 border-t border-light-outline-variant/60 pt-5">
            <h4 className="font-semibold">
              Riwayat harga — {medicines.find((item) => item.id === priceHistoryMedicineId)?.name}
            </h4>
            {priceHistory.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-light-on-surface-variant">
                {priceHistory.map((entry) => (
                  <li className="flex flex-wrap justify-between gap-2" key={entry.id}>
                    <span>
                      {entry.oldPrice === null ? "Harga awal" : formatCurrency(entry.oldPrice)} →{" "}
                      {formatCurrency(entry.newPrice)} · {entry.reason ?? "Tanpa alasan"}
                    </span>
                    <time dateTime={entry.createdAt}>
                      {new Date(entry.createdAt).toLocaleString("id-ID")}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-light-on-surface-variant">
                Belum ada perubahan harga.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
