import { useState } from "react";
import type { ExpiringBatch, MedicineStock, StockListResult } from "../../../api";
import { Icon } from "../../../components/atoms/Icon";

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

  const expiredCount = expiringBatches.filter((batch) => batch.isExpired).length;
  const stockTotalUnits =
    stockResult?.items.reduce((sum, medicine) => sum + medicine.stockTotal, 0) ?? 0;

  return (
    <div className="space-y-5">
      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
              <Icon name="inventory" />
            </span>
            <div>
              <h3 className="panel-title">Stok obat dan batch</h3>
              <p className="mt-1 text-sm text-light-on-surface-variant">
                Stok terbaru dari backend, termasuk perubahan setelah transaksi kasir.
              </p>
            </div>
          </div>
          <button
            className="button-secondary"
            disabled={isLoading}
            onClick={onStockRefresh}
            type="button"
          >
            <Icon className="size-4" name="refresh" />
            Perbarui stok
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <form
            className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onStockSearchSubmit();
            }}
          >
            <label className="relative min-w-56 flex-1 sm:max-w-md">
              <span className="sr-only">Cari stok obat</span>
              <Icon
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-light-outline"
                name="search"
              />
              <input
                className="field w-full pl-10 pr-9"
                onChange={(event) => onStockSearchChange(event.target.value)}
                placeholder="Cari nama obat..."
                type="search"
                value={stockSearch}
              />
              {stockSearch ? (
                <button
                  aria-label="Hapus pencarian stok"
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container-high"
                  onClick={() => onStockSearchChange("")}
                  type="button"
                >
                  <Icon className="size-3.5" name="close" />
                </button>
              ) : null}
            </label>
            <button className="button-secondary" type="submit">
              Cari
            </button>
          </form>
          <span className="rounded-full bg-light-surface-container-low px-3 py-1.5 text-xs font-medium text-light-on-surface-variant">
            {stockResult?.total ?? 0} obat · {stockTotalUnits} unit tersedia
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Obat</th>
                <th>Kategori</th>
                <th>Stok total</th>
                <th>Batch / sisa / kedaluwarsa</th>
              </tr>
            </thead>
            <tbody>
              {stockResult?.items.map((medicine: MedicineStock) => (
                <tr key={medicine.medicineId}>
                  <td className="font-semibold">{medicine.medicineName}</td>
                  <td>{medicine.categoryName}</td>
                  <td className="whitespace-nowrap font-semibold text-light-primary">
                    {medicine.stockTotal} {medicine.unit}
                  </td>
                  <td>
                    {medicine.batches.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {medicine.batches.map((batch) => (
                          <span
                            className={[
                              "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium",
                              batch.isExpired
                                ? "border-light-error/30 bg-light-error-container text-light-on-error-container"
                                : "border-light-outline-variant/50 bg-light-surface-container-low text-light-on-surface-variant",
                            ].join(" ")}
                            key={batch.id}
                          >
                            <span className="font-semibold">{batch.batchNumber}</span>
                            <span>
                              {batch.qtyOnHand} {medicine.unit}
                            </span>
                            <span>· {batch.expiresOn}</span>
                            {batch.isExpired ? <span className="font-bold">EXPIRED</span> : null}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-light-on-surface-variant">Belum ada stok batch</span>
                    )}
                  </td>
                </tr>
              ))}
              {stockResult?.items.length === 0 ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={4}>
                    Obat tidak ditemukan.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {stockResult ? (
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-light-on-surface-variant">
            <span>
              Halaman {stockResult.page} · {stockResult.total} obat
            </span>
            <div className="flex gap-2">
              <button
                className="button-secondary px-3 py-1.5 text-xs"
                disabled={stockResult.page <= 1 || isLoading}
                onClick={() => onLoadStockPage(stockPage - 1)}
                type="button"
              >
                Sebelumnya
              </button>
              <button
                className="button-secondary px-3 py-1.5 text-xs"
                disabled={stockResult.page * stockResult.limit >= stockResult.total || isLoading}
                onClick={() => onLoadStockPage(stockPage + 1)}
                type="button"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="panel">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-light-tertiary-container text-light-on-tertiary-container">
              <Icon name="alert" />
            </span>
            <div>
              <h3 className="panel-title">Batch mendekati atau melewati kedaluwarsa</h3>
              <p className="mt-1 max-w-2xl text-sm text-light-on-surface-variant">
                Mencakup batch kedaluwarsa dan batch berstok yang perlu dipantau. Tanggal dapat
                diperbarui dengan alasan wajib.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-light-surface-container-low px-3 py-1.5 text-xs text-light-on-surface-variant">
              {expiringBatches.length} batch · {expiredCount} kedaluwarsa
            </span>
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
        </div>

        <div className="mt-4 overflow-x-auto">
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
                    <td className="font-mono text-xs">{batch.batchNumber}</td>
                    <td>{batch.qtyOnHand}</td>
                    <td className="whitespace-nowrap">{batch.expiresOn}</td>
                    <td>
                      <span
                        className={
                          batch.isExpired
                            ? "status-badge bg-light-error-container text-light-on-error-container"
                            : "status-badge bg-light-tertiary-container text-light-on-tertiary-container"
                        }
                      >
                        {batch.isExpired ? "Kedaluwarsa" : "Perlu dipantau"}
                      </span>
                    </td>
                    <td>
                      {isEditing ? (
                        <form
                          className="flex flex-wrap items-end gap-2 py-1"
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
                          className="button-secondary px-3 py-1.5 text-xs"
                          onClick={() => startEdit(batch)}
                          type="button"
                        >
                          <Icon className="size-3.5" name="calendar" />
                          Ubah expiry
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {expiringBatches.length === 0 ? (
                <tr>
                  <td className="py-10 text-center text-light-on-surface-variant" colSpan={6}>
                    Tidak ada batch pada rentang yang dipilih.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
