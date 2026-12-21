import { useState } from "react";
import type { ExpiringBatch, MedicineStock, StockListResult } from "../../../api";

export type StockBatchViewProps = {
  stockResult: StockListResult | null;
  stockSearch: string;
  stockPage: number;
  isLoading: boolean;
  onStockSearchChange: (value: string) => void;
  onStockSearchSubmit: () => void;
  onStockRefresh: () => void;
  onLoadStockPage: (page: number) => void;
  expiringBatches: ExpiringBatch[];
  withinDays: number;
  onWithinDaysChange: (days: number) => void;
  onExpiryRefresh: () => void;
  onUpdateExpiry: (batchId: string, expiresOn: string, reason: string) => Promise<void>;
};

export function StockBatchView({
  stockResult,
  stockSearch,
  stockPage,
  isLoading,
  onStockSearchChange,
  onStockSearchSubmit,
  onStockRefresh,
  onLoadStockPage,
  expiringBatches,
  withinDays,
  onWithinDaysChange,
  onExpiryRefresh,
  onUpdateExpiry,
}: StockBatchViewProps) {
  const [editingBatchId, setEditingBatchId] = useState("");
  const [expiryDraft, setExpiryDraft] = useState("");
  const [reasonDraft, setReasonDraft] = useState("");

  function startEdit(batch: ExpiringBatch) {
    setEditingBatchId(batch.id);
    setExpiryDraft(batch.expiresOn);
    setReasonDraft("");
  }

  async function submitEdit(batchId: string) {
    await onUpdateExpiry(batchId, expiryDraft, reasonDraft.trim());
    setEditingBatchId("");
    setExpiryDraft("");
    setReasonDraft("");
  }

  return (
    <div className="space-y-6">
      <div className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="panel-title">Stok obat dan batch</h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">
              Stok terbaru dari backend, termasuk perubahan setelah transaksi kasir.
            </p>
          </div>
          <button className="button-secondary" onClick={onStockRefresh} type="button">
            Perbarui stok
          </button>
        </div>
        <form
          className="mt-5 flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onStockSearchSubmit();
          }}
        >
          <label className="field-label min-w-56 flex-1">
            Cari obat
            <div className="relative">
              <input
                className="field w-full pr-9"
                onChange={(event) => onStockSearchChange(event.target.value)}
                placeholder="Ketik nama obat (langsung muncul, tahan typo)..."
                type="search"
                value={stockSearch}
              />
              {stockSearch ? (
                <button aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs text-light-on-surface-variant hover:bg-light-surface-container-high" onClick={() => onStockSearchChange("")} type="button">
                  ×
                </button>
              ) : null}
            </div>
          </label>
          <button className="button-primary" type="submit">Cari</button>
        </form>
        <div className="mt-5 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Obat</th>
                <th>Kategori</th>
                <th>Stok total</th>
                <th>Batch / sisa / expiry</th>
              </tr>
            </thead>
            <tbody>
              {stockResult?.items.map((medicine: MedicineStock) => (
                <tr key={medicine.medicineId}>
                  <td className="font-semibold">{medicine.medicineName}</td>
                  <td>{medicine.categoryName}</td>
                  <td>
                    {medicine.stockTotal} {medicine.unit}
                  </td>
                  <td>
                    {medicine.batches.length > 0 ? (
                      <ul className="space-y-1">
                        {medicine.batches.map((batch) => (
                          <li key={batch.id}>
                            {batch.batchNumber}: {batch.qtyOnHand} {medicine.unit} ·{" "}
                            {batch.expiresOn}
                            {batch.isExpired ? " · EXPIRED" : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-light-on-surface-variant">Belum ada stok batch</span>
                    )}
                  </td>
                </tr>
              ))}
              {stockResult?.items.length === 0 ? (
                <tr>
                  <td className="py-6 text-center text-light-on-surface-variant" colSpan={4}>
                    Obat tidak ditemukan.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {stockResult ? (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
            <span>
              Halaman {stockResult.page} · {stockResult.total} obat
            </span>
            <div className="flex gap-2">
              <button
                className="button-secondary"
                disabled={stockResult.page <= 1 || isLoading}
                onClick={() => onLoadStockPage(stockPage - 1)}
                type="button"
              >
                Sebelumnya
              </button>
              <button
                className="button-secondary"
                disabled={stockResult.page * stockResult.limit >= stockResult.total || isLoading}
                onClick={() => onLoadStockPage(stockPage + 1)}
                type="button"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="panel">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="panel-title">Batch mendekati atau melewati expiry</h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">
              Daftar mencakup batch expired dan batch dengan stok yang masih tersedia. Tanggal bisa diperbarui dengan alasan wajib.
            </p>
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onExpiryRefresh();
            }}
          >
            <label className="field-label">
              Dalam (hari)
              <input
                className="field w-24"
                max="365"
                min="0"
                onChange={(event) => onWithinDaysChange(Number(event.target.value))}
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
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {expiringBatches.map((batch) => {
                const isEditing = editingBatchId === batch.id;
                return (
                  <tr key={batch.id}>
                    <td className="font-semibold">{batch.medicineName}</td>
                    <td>{batch.batchNumber}</td>
                    <td>{batch.qtyOnHand}</td>
                    <td>{batch.expiresOn}</td>
                    <td>
                      <span
                        className={batch.isExpired ? "status-badge status-danger" : "status-badge"}
                      >
                        {batch.isExpired ? "Expired" : "Perlu dipantau"}
                      </span>
                    </td>
                    <td>
                      {isEditing ? (
                        <form
                          className="flex flex-wrap items-end gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void submitEdit(batch.id);
                          }}
                        >
                          <label className="field-label">
                            Tanggal baru
                            <input
                              className="field w-36"
                              onChange={(event) => setExpiryDraft(event.target.value)}
                              required
                              type="date"
                              value={expiryDraft}
                            />
                          </label>
                          <label className="field-label min-w-52 flex-1">
                            Alasan
                            <input
                              className="field"
                              maxLength={500}
                              minLength={3}
                              onChange={(event) => setReasonDraft(event.target.value)}
                              placeholder="Contoh: koreksi label pabrik"
                              required
                              value={reasonDraft}
                            />
                          </label>
                          <button className="button-primary" disabled={isLoading} type="submit">
                            Simpan
                          </button>
                          <button
                            className="button-secondary"
                            onClick={() => setEditingBatchId("")}
                            type="button"
                          >
                            Batal
                          </button>
                        </form>
                      ) : (
                        <button
                          className="button-secondary"
                          onClick={() => startEdit(batch)}
                          type="button"
                        >
                          Ubah expiry
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {expiringBatches.length === 0 ? (
                <tr>
                  <td className="py-6 text-center text-light-on-surface-variant" colSpan={6}>
                    Tidak ada batch pada rentang yang dipilih.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
