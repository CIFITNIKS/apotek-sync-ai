import { Fragment, useEffect, useState, type FormEvent } from "react";
import {
  api,
  type Category,
  type ExpiringBatch,
  type Medicine,
  type PriceHistoryEntry,
  type Supplier,
} from "../../api";
import { errorMessage, formatCurrency } from "../../format";

type ManagerTab = "master" | "receipt" | "expiry";

const tabLabels: Record<ManagerTab, string> = {
  master: "Master data",
  receipt: "Penerimaan",
  expiry: "Kedaluwarsa",
};

function StatusNotice({ error, success }: { error: string; success: string }) {
  return (
    <>
      {error ? (
        <p className="notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="notice-success" role="status">
          {success}
        </p>
      ) : null}
    </>
  );
}

export default function ManagerPanel({ token }: { token: string }) {
  const [activeTab, setActiveTab] = useState<ManagerTab>("master");
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [expiringBatches, setExpiringBatches] = useState<ExpiringBatch[]>([]);
  const [editingPriceFor, setEditingPriceFor] = useState<string | null>(null);
  const [priceHistoryMedicineId, setPriceHistoryMedicineId] = useState<string | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [search, setSearch] = useState("");
  const [withinDays, setWithinDays] = useState(30);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([
      api.listCategories(token),
      api.listSuppliers(token),
      api.listMedicines(token),
      api.listExpiringBatches(token, 30),
    ])
      .then(([categoryResult, supplierResult, medicineResult, expiryResult]) => {
        if (!isCurrent) {
          return;
        }
        setCategories(categoryResult.items);
        setSuppliers(supplierResult.items);
        setMedicines(medicineResult.items);
        setExpiringBatches(expiryResult.items);
      })
      .catch((loadError: unknown) => {
        if (isCurrent) {
          setError(errorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [token]);

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const category = await api.createCategory(token, name);
      setCategories((current) =>
        [...current, category].sort((a, b) => a.name.localeCompare(b.name)),
      );
      form.reset();
      setSuccess("Kategori berhasil ditambahkan.");
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const supplier = await api.createSupplier(
        token,
        String(data.get("name") ?? "").trim(),
        data.get("isSynthetic") === "on",
      );
      setSuppliers((current) =>
        [...current, supplier].sort((a, b) => a.name.localeCompare(b.name)),
      );
      form.reset();
      setSuccess("Pemasok berhasil ditambahkan.");
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const medicine = await api.createMedicine(token, {
        categoryId: String(data.get("categoryId") ?? ""),
        name: String(data.get("name") ?? "").trim(),
        unit: String(data.get("unit") ?? "").trim(),
        sellingPrice: Number(data.get("sellingPrice")),
        isSynthetic: data.get("isSynthetic") === "on",
      });
      setMedicines((current) =>
        [...current, medicine].sort((a, b) => a.name.localeCompare(b.name)),
      );
      form.reset();
      setSuccess("Obat berhasil ditambahkan.");
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitReceipt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      await api.createReceipt(token, {
        supplierId: String(data.get("supplierId") ?? ""),
        invoiceNo: String(data.get("invoiceNo") ?? "").trim(),
        isSynthetic: data.get("isSynthetic") === "on",
        items: [
          {
            medicineId: String(data.get("medicineId") ?? ""),
            batchNumber: String(data.get("batchNumber") ?? "").trim(),
            qty: Number(data.get("qty")),
            unitCost: Number(data.get("unitCost")),
            expiresOn: String(data.get("expiresOn") ?? ""),
          },
        ],
      });
      form.reset();
      setSuccess("Penerimaan dan pergerakan stok berhasil dicatat.");
      try {
        const expiryResult = await api.listExpiringBatches(token, withinDays);
        setExpiringBatches(expiryResult.items);
      } catch (refreshError) {
        setError(
          `Penerimaan tersimpan, tetapi daftar expiry gagal diperbarui: ${errorMessage(refreshError)}`,
        );
      }
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function searchMedicines(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listMedicines(token, search);
      setMedicines(result.items);
    } catch (searchError) {
      setError(errorMessage(searchError));
    } finally {
      setIsLoading(false);
    }
  }

  async function submitPriceUpdate(event: FormEvent<HTMLFormElement>, medicineId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const updatedMedicine = await api.updateMedicinePrice(
        token,
        medicineId,
        Number(data.get("sellingPrice")),
        String(data.get("reason") ?? "").trim(),
      );
      setMedicines((current) =>
        current.map((medicine) => (medicine.id === medicineId ? updatedMedicine : medicine)),
      );
      setEditingPriceFor(null);
      setSuccess("Harga berhasil diperbarui dan riwayat perubahan dicatat.");
      if (priceHistoryMedicineId === medicineId) {
        try {
          const history = await api.listPriceHistory(token, medicineId);
          setPriceHistory(history.items);
        } catch (historyError) {
          setError(`Harga tersimpan, tetapi riwayat gagal dimuat: ${errorMessage(historyError)}`);
        }
      }
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function togglePriceHistory(medicineId: string) {
    setError("");
    if (priceHistoryMedicineId === medicineId) {
      setPriceHistoryMedicineId(null);
      setPriceHistory([]);
      return;
    }
    setIsLoading(true);
    try {
      const history = await api.listPriceHistory(token, medicineId);
      setPriceHistoryMedicineId(medicineId);
      setPriceHistory(history.items);
    } catch (historyError) {
      setError(errorMessage(historyError));
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshExpiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const result = await api.listExpiringBatches(token, withinDays);
      setExpiringBatches(result.items);
    } catch (expiryError) {
      setError(errorMessage(expiryError));
    } finally {
      setIsLoading(false);
    }
  }

  const tabs = (Object.keys(tabLabels) as ManagerTab[]).map((tab) => (
    <button
      aria-pressed={activeTab === tab}
      className={activeTab === tab ? "tab-button tab-button-active" : "tab-button"}
      key={tab}
      onClick={() => {
        setError("");
        setSuccess("");
        setActiveTab(tab);
      }}
      type="button"
    >
      {tabLabels[tab]}
    </button>
  ));

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold text-emerald-700">Operasional</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">Inventori apotek</h2>
        <p className="mt-2 text-sm text-slate-600">
          Master obat, penerimaan batch, dan pemantauan expiry.
        </p>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">{tabs}</div>
      <StatusNotice error={error} success={success} />
      {isLoading ? <p className="my-4 text-sm text-slate-500">Memuat data...</p> : null}

      {activeTab === "master" ? (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-3">
            <form className="panel space-y-4" onSubmit={submitCategory}>
              <h3 className="panel-title">Tambah kategori</h3>
              <label className="field-label">
                Nama kategori
                <input className="field" maxLength={100} name="name" required />
              </label>
              <button className="button-primary" disabled={isSubmitting} type="submit">
                Simpan kategori
              </button>
            </form>

            <form className="panel space-y-4" onSubmit={submitSupplier}>
              <h3 className="panel-title">Tambah pemasok</h3>
              <label className="field-label">
                Nama pemasok
                <input className="field" maxLength={160} name="name" required />
              </label>
              <label className="check-label">
                <input defaultChecked name="isSynthetic" type="checkbox" />
                Data sintetis
              </label>
              <button className="button-primary" disabled={isSubmitting} type="submit">
                Simpan pemasok
              </button>
            </form>

            <form className="panel space-y-4" onSubmit={submitMedicine}>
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
                  <input
                    className="field"
                    maxLength={40}
                    name="unit"
                    placeholder="tablet"
                    required
                  />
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
              <label className="check-label">
                <input defaultChecked name="isSynthetic" type="checkbox" />
                Data sintetis
              </label>
              <button
                className="button-primary"
                disabled={isSubmitting || categories.length === 0}
                type="submit"
              >
                Simpan obat
              </button>
            </form>
          </div>

          <div className="panel">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="panel-title">Daftar obat</h3>
                <p className="mt-1 text-sm text-slate-500">{medicines.length} hasil</p>
              </div>
              <form className="flex w-full gap-2 sm:w-auto" onSubmit={searchMedicines}>
                <label className="sr-only" htmlFor="medicine-search">
                  Cari obat
                </label>
                <input
                  className="field min-w-0 sm:w-64"
                  id="medicine-search"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari obat atau kategori"
                  value={search}
                />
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
                    <th>Status data</th>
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
                        <td>{medicine.isSynthetic ? "SINTETIS" : "Data operasional"}</td>
                        <td>
                          <div className="flex gap-2 whitespace-nowrap">
                            <button
                              className="text-sm font-semibold text-emerald-800 hover:text-emerald-950"
                              onClick={() =>
                                setEditingPriceFor((current) =>
                                  current === medicine.id ? null : medicine.id,
                                )
                              }
                              type="button"
                            >
                              Ubah harga
                            </button>
                            <button
                              className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                              onClick={() => void togglePriceHistory(medicine.id)}
                              type="button"
                            >
                              Riwayat
                            </button>
                          </div>
                        </td>
                      </tr>
                      {editingPriceFor === medicine.id ? (
                        <tr>
                          <td className="bg-slate-50" colSpan={6}>
                            <form
                              className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto]"
                              onSubmit={(event) => void submitPriceUpdate(event, medicine.id)}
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
                      <td className="py-6 text-center text-slate-500" colSpan={6}>
                        Belum ada data obat.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            {priceHistoryMedicineId ? (
              <div className="mt-5 border-t border-slate-200 pt-5">
                <h4 className="font-semibold">
                  Riwayat harga —{" "}
                  {medicines.find((item) => item.id === priceHistoryMedicineId)?.name}
                </h4>
                {priceHistory.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {priceHistory.map((entry) => (
                      <li className="flex flex-wrap justify-between gap-2" key={entry.id}>
                        <span>
                          {entry.oldPrice === null ? "Harga awal" : formatCurrency(entry.oldPrice)}{" "}
                          → {formatCurrency(entry.newPrice)} · {entry.reason ?? "Tanpa alasan"}
                        </span>
                        <time dateTime={entry.createdAt}>
                          {new Date(entry.createdAt).toLocaleString("id-ID")}
                        </time>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">Belum ada perubahan harga.</p>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {activeTab === "receipt" ? (
        <form className="panel max-w-3xl space-y-5" onSubmit={submitReceipt}>
          <div>
            <h3 className="panel-title">Catat penerimaan batch</h3>
            <p className="mt-1 text-sm text-slate-500">
              Data penerimaan, penambahan stok, dan movement disimpan sebagai satu transaksi.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">
              Pemasok
              <select className="field" name="supplierId" required>
                <option value="">Pilih pemasok</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Nomor faktur
              <input className="field" maxLength={128} name="invoiceNo" required />
            </label>
            <label className="field-label">
              Obat
              <select className="field" name="medicineId" required>
                <option value="">Pilih obat</option>
                {medicines
                  .filter((medicine) => medicine.isActive)
                  .map((medicine) => (
                    <option key={medicine.id} value={medicine.id}>
                      {medicine.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field-label">
              Nomor batch
              <input className="field" maxLength={128} name="batchNumber" required />
            </label>
            <label className="field-label">
              Jumlah
              <input className="field" min="1" name="qty" required type="number" />
            </label>
            <label className="field-label">
              Harga modal per unit (Rp)
              <input className="field" min="0" name="unitCost" required step="0.01" type="number" />
            </label>
            <label className="field-label">
              Tanggal kedaluwarsa
              <input className="field" name="expiresOn" required type="date" />
            </label>
            <label className="check-label self-end pb-3">
              <input defaultChecked name="isSynthetic" type="checkbox" />
              Data sintetis
            </label>
          </div>
          <button
            className="button-primary"
            disabled={isSubmitting || suppliers.length === 0 || medicines.length === 0}
            type="submit"
          >
            {isSubmitting ? "Menyimpan..." : "Simpan penerimaan"}
          </button>
        </form>
      ) : null}

      {activeTab === "expiry" ? (
        <div className="panel">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="panel-title">Batch mendekati atau melewati expiry</h3>
              <p className="mt-1 text-sm text-slate-500">
                Daftar mencakup batch expired dan batch dengan stok yang masih tersedia.
              </p>
            </div>
            <form className="flex items-end gap-2" onSubmit={refreshExpiry}>
              <label className="field-label">
                Dalam (hari)
                <input
                  className="field w-24"
                  max="365"
                  min="0"
                  onChange={(event) => setWithinDays(Number(event.target.value))}
                  type="number"
                  value={withinDays}
                />
              </label>
              <button className="button-secondary" type="submit">
                Perbarui
              </button>
            </form>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obat</th>
                  <th>Batch</th>
                  <th>Sisa stok</th>
                  <th>Kedaluwarsa</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {expiringBatches.map((batch) => {
                  return (
                    <tr key={batch.id}>
                      <td className="font-semibold">{batch.medicineName}</td>
                      <td>{batch.batchNumber}</td>
                      <td>{batch.qtyOnHand}</td>
                      <td>{batch.expiresOn}</td>
                      <td>
                        <span
                          className={
                            batch.isExpired ? "status-badge status-danger" : "status-badge"
                          }
                        >
                          {batch.isExpired ? "Expired" : "Perlu dipantau"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {expiringBatches.length === 0 ? (
                  <tr>
                    <td className="py-6 text-center text-slate-500" colSpan={5}>
                      Tidak ada batch pada rentang yang dipilih.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </section>
  );
}
