import { useEffect, useState, type FormEvent } from "react";
import {
  api,
  type Supplier,
  type Medicine,
  type ReceiptListItem,
  type ReceiptDetail,
} from "../../../api";
import { errorMessage, formatDateTime, formatCurrency } from "../../../format";
import { Icon } from "../../../components/atoms/Icon";
import { useRealtimeRefresh } from "../../../hooks/useRealtimeUpdates";

export type ReceiptViewProps = {
  token: string;
  suppliers: Supplier[];
  medicines: Medicine[];
  isSubmitting: boolean;
  onSubmit: (payload: {
    supplierId: string;
    invoiceNo: string;
    items: {
      medicineId: string;
      batchNumber: string;
      qty: number;
      unitCost: number;
      expiresOn: string;
    }[];
  }) => Promise<boolean>;
};

type ItemRow = {
  medicineId: string;
  batchNumber: string;
  qty: number;
  unitCost: number;
  expiresOn: string;
};
const emptyItem = (): ItemRow => ({
  medicineId: "",
  batchNumber: "",
  qty: 1,
  unitCost: 0,
  expiresOn: "",
});

export function ReceiptView({
  token,
  suppliers,
  medicines,
  isSubmitting,
  onSubmit,
}: ReceiptViewProps) {
  const activeSuppliers = suppliers.filter((supplier) => supplier.isActive);
  const activeMedicines = medicines.filter((medicine) => medicine.isActive);
  const [supplierId, setSupplierId] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [items, setItems] = useState<ItemRow[]>([emptyItem()]);
  const [receipts, setReceipts] = useState<ReceiptListItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<ReceiptDetail | null>(null);
  const [err, setErr] = useState("");
  const limit = 10;

  async function loadReceipts(p = page) {
    try {
      const r = await api.listReceipts(token, p, limit);
      setReceipts(r.items);
      setTotal(r.total);
      setPage(r.page);
    } catch (error: unknown) {
      setErr(errorMessage(error));
    }
  }
  useRealtimeRefresh(() => loadReceipts(page));
  useEffect(() => {
    void loadReceipts(1);
  }, []);

  function setItem(i: number, patch: Partial<ItemRow>) {
    setItems((cur) => cur.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addRow() {
    setItems((cur) => [...cur, emptyItem()]);
  }
  function removeRow(i: number) {
    setItems((cur) => (cur.length === 1 ? cur : cur.filter((_, idx) => idx !== i)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const ok = await onSubmit({ supplierId, invoiceNo: invoiceNo.trim(), items });
    if (ok) {
      setSupplierId("");
      setInvoiceNo("");
      setItems([emptyItem()]);
      void loadReceipts(1);
    }
  }

  async function openDetail(id: string) {
    try {
      setSelected(await api.getReceipt(token, id));
    } catch (error: unknown) {
      setErr(errorMessage(error));
    }
  }

  return (
    <div className="space-y-5">
      <form className="panel space-y-5" onSubmit={handleSubmit}>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Icon name="packagePlus" />
          </span>
          <div>
            <h3 className="panel-title">Catat penerimaan barang</h3>
            <p className="mt-1 max-w-2xl text-sm text-light-on-surface-variant">
              Satu faktur dapat berisi banyak item/batch. Disimpan sebagai satu transaksi beserta
              jejak audit.
            </p>
          </div>
        </div>

        <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <label className="field-label">
            Pemasok
            <select
              className="field"
              onChange={(e) => setSupplierId(e.target.value)}
              required
              value={supplierId}
            >
              <option value="">Pilih pemasok</option>
              {activeSuppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Nomor faktur
            <input
              className="field"
              maxLength={128}
              onChange={(e) => setInvoiceNo(e.target.value)}
              placeholder="Contoh: INV-2026-001"
              required
              value={invoiceNo}
            />
          </label>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-title-md text-light-on-surface">Item penerimaan</h4>
              <p className="text-xs text-light-on-surface-variant">
                {items.length} item · pastikan nomor batch dan tanggal kedaluwarsa sesuai label.
              </p>
            </div>
            <button className="button-secondary" onClick={addRow} type="button">
              <Icon className="size-4" name="plus" />
              Tambah item
            </button>
          </div>

          {items.map((it, i) => (
            <div
              className="rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-low p-4"
              key={i}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-light-surface-container-high px-2.5 py-1 text-[11px] font-semibold text-light-on-surface-variant">
                  Item {i + 1}
                </span>
                {items.length > 1 ? (
                  <button
                    aria-label={`Hapus item ${i + 1}`}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-light-error transition hover:bg-light-error-container"
                    onClick={() => removeRow(i)}
                    type="button"
                  >
                    <Icon className="size-3.5" name="close" />
                    Hapus
                  </button>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <label className="field-label sm:col-span-2 xl:col-span-2">
                  Obat
                  <select
                    className="field"
                    onChange={(e) => setItem(i, { medicineId: e.target.value })}
                    required
                    value={it.medicineId}
                  >
                    <option value="">Pilih obat</option>
                    {activeMedicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  No. batch
                  <input
                    className="field"
                    maxLength={128}
                    onChange={(e) => setItem(i, { batchNumber: e.target.value })}
                    required
                    value={it.batchNumber}
                  />
                </label>
                <label className="field-label">
                  Qty
                  <input
                    className="field"
                    min="1"
                    onChange={(e) => setItem(i, { qty: Number(e.target.value) })}
                    required
                    type="number"
                    value={it.qty}
                  />
                </label>
                <label className="field-label">
                  Modal/unit (Rp)
                  <input
                    className="field"
                    min="0"
                    onChange={(e) => setItem(i, { unitCost: Number(e.target.value) })}
                    required
                    step="0.01"
                    type="number"
                    value={it.unitCost}
                  />
                </label>
                <label className="field-label sm:col-span-2 xl:col-span-2">
                  Kedaluwarsa
                  <input
                    className="field"
                    onChange={(e) => setItem(i, { expiresOn: e.target.value })}
                    required
                    type="date"
                    value={it.expiresOn}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {err ? (
          <p className="notice-error" role="alert">
            {err}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="button-primary"
            disabled={isSubmitting || activeSuppliers.length === 0 || activeMedicines.length === 0}
            type="submit"
          >
            <Icon className="size-4" name="check" />
            {isSubmitting ? "Menyimpan..." : "Simpan penerimaan"}
          </button>
          {activeSuppliers.length === 0 || activeMedicines.length === 0 ? (
            <p className="text-xs text-warning">
              Tambahkan pemasok aktif dan obat aktif terlebih dahulu di menu Master obat.
            </p>
          ) : null}
        </div>
      </form>

      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
              <Icon name="history" />
            </span>
            <div>
              <h3 className="panel-title">Riwayat penerimaan</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Klik faktur untuk melihat detail item/batch.
              </p>
            </div>
          </div>
          <button
            className="button-secondary"
            onClick={() => void loadReceipts(page)}
            type="button"
          >
            <Icon className="size-4" name="refresh" />
            Muat ulang
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Faktur</th>
                <th>Pemasok</th>
                <th>Item</th>
                <th>Total qty</th>
                <th>Dicatat oleh</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => (
                <tr
                  className="cursor-pointer transition-colors hover:bg-light-surface-container-low"
                  key={receipt.id}
                  onClick={() => void openDetail(receipt.id)}
                >
                  <td className="whitespace-nowrap">{formatDateTime(receipt.createdAt)}</td>
                  <td className="font-semibold text-light-primary">{receipt.invoiceNo}</td>
                  <td>{receipt.supplierName}</td>
                  <td>{receipt.itemCount}</td>
                  <td>{receipt.totalQty}</td>
                  <td>{receipt.receivedByName ?? "-"}</td>
                </tr>
              ))}
              {receipts.length === 0 ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={6}>
                    Belum ada penerimaan.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
          <span>
            Halaman {page} · {total} penerimaan
          </span>
          <div className="flex gap-2">
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={page <= 1}
              onClick={() => void loadReceipts(page - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button-secondary px-3 py-1.5 text-xs"
              disabled={page * limit >= total}
              onClick={() => void loadReceipts(page + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {selected ? (
        <section className="panel" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-light-primary">
                Detail penerimaan
              </p>
              <h4 className="mt-1 font-display text-lg font-bold text-light-on-surface">
                {selected.invoiceNo}
              </h4>
              <p className="mt-1 text-xs text-light-on-surface-variant">
                {selected.supplierName} · {formatDateTime(selected.createdAt)} · oleh{" "}
                {selected.receivedByName ?? "-"}
              </p>
            </div>
            <button
              aria-label="Tutup detail penerimaan"
              className="button-secondary px-3 py-2"
              onClick={() => setSelected(null)}
              type="button"
            >
              <Icon className="size-4" name="close" />
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Obat</th>
                  <th>Batch</th>
                  <th>Qty</th>
                  <th>Modal/unit</th>
                  <th>Kedaluwarsa</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="font-medium">{it.medicineName}</td>
                    <td className="font-mono text-xs">{it.batchNumber}</td>
                    <td>
                      {it.qty} {it.unit}
                    </td>
                    <td>{formatCurrency(it.unitCost)}</td>
                    <td>{it.expiresOn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
