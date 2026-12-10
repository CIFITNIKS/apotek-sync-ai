import type { FormEvent } from "react";
import type { Supplier, Medicine } from "../../../api";

export type ReceiptViewProps = {
  suppliers: Supplier[];
  medicines: Medicine[];
  isSubmitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ReceiptView({ suppliers, medicines, isSubmitting, onSubmit }: ReceiptViewProps) {
  return (
    <form className="panel max-w-3xl space-y-5" onSubmit={onSubmit}>
      <div>
        <h3 className="panel-title">Catat penerimaan batch</h3>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          Data penerimaan, penambahan stok, dan movement disimpan sebagai satu transaksi.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">
          Pemasok
          <select className="field" name="supplierId" required>
            <option value="">Pilih pemasok</option>
            {suppliers
              .filter((supplier) => supplier.isActive)
              .map((supplier) => (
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
  );
}
