import { useEffect, useState, type FormEvent } from "react";
import { api, type Supplier, type Medicine, type ReceiptListItem, type ReceiptDetail } from "../../../api";
import { errorMessage, formatDateTime, formatCurrency } from "../../../format";
import { useRealtimeRefresh } from "../../../hooks/useRealtimeUpdates";

export type ReceiptViewProps = {
  token: string;
  suppliers: Supplier[];
  medicines: Medicine[];
  isSubmitting: boolean;
  onSubmit: (payload: { supplierId: string; invoiceNo: string; items: { medicineId: string; batchNumber: string; qty: number; unitCost: number; expiresOn: string }[] }) => Promise<boolean>;
};

type ItemRow = { medicineId: string; batchNumber: string; qty: number; unitCost: number; expiresOn: string };
const emptyItem = (): ItemRow => ({ medicineId: "", batchNumber: "", qty: 1, unitCost: 0, expiresOn: "" });

export function ReceiptView({ token, suppliers, medicines, isSubmitting, onSubmit }: ReceiptViewProps) {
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

  async function loadReceipts(p=page){
    try { const r = await api.listReceipts(token, p, limit); setReceipts(r.items); setTotal(r.total); setPage(r.page); }
    catch(e){ setErr(errorMessage(e)); }
  }
  useRealtimeRefresh(() => loadReceipts(page));
  useEffect(()=>{ void loadReceipts(1); },[]);

  function setItem(i:number, patch: Partial<ItemRow>) { setItems((cur)=>cur.map((r,idx)=> idx===i?{...r,...patch}:r)); }
  function addRow(){ setItems((cur)=>[...cur, emptyItem()]); }
  function removeRow(i:number){ setItems((cur)=> cur.length===1?cur : cur.filter((_,idx)=>idx!==i)); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const ok = await onSubmit({ supplierId, invoiceNo: invoiceNo.trim(), items });
    if (ok) { setSupplierId(""); setInvoiceNo(""); setItems([emptyItem()]); void loadReceipts(1); }
  }

  async function openDetail(id:string){
    try { setSelected(await api.getReceipt(token, id)); } catch(e){ setErr(errorMessage(e)); }
  }

  return (
    <div className="space-y-6">
      <form className="panel space-y-5" onSubmit={handleSubmit}>
        <div>
          <h3 className="panel-title">Catat penerimaan barang</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">Satu faktur bisa berisi banyak item/batch. Disimpan sebagai satu transaksi + jejak audit.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 max-w-3xl">
          <label className="field-label">Pemasok
            <select className="field" value={supplierId} onChange={(e)=>setSupplierId(e.target.value)} required>
              <option value="">Pilih pemasok</option>
              {activeSuppliers.map((s)=>(<option key={s.id} value={s.id}>{s.name}</option>))}
            </select>
          </label>
          <label className="field-label">Nomor faktur
            <input className="field" maxLength={128} value={invoiceNo} onChange={(e)=>setInvoiceNo(e.target.value)} required />
          </label>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between"><h4 className="font-semibold">Item penerimaan</h4><button type="button" className="button-secondary" onClick={addRow}>+ Tambah item</button></div>
          {items.map((it, i) => (
            <div key={i} className="grid gap-3 rounded-xl border border-light-outline-variant/40 p-3 sm:grid-cols-6">
              <label className="field-label sm:col-span-2">Obat
                <select className="field" value={it.medicineId} onChange={(e)=>setItem(i,{medicineId:e.target.value})} required>
                  <option value="">Pilih obat</option>
                  {activeMedicines.map((m)=>(<option key={m.id} value={m.id}>{m.name}</option>))}
                </select>
              </label>
              <label className="field-label">No. batch
                <input className="field" value={it.batchNumber} onChange={(e)=>setItem(i,{batchNumber:e.target.value})} required maxLength={128} />
              </label>
              <label className="field-label">Qty
                <input className="field" type="number" min="1" value={it.qty} onChange={(e)=>setItem(i,{qty:Number(e.target.value)})} required />
              </label>
              <label className="field-label">Modal/unit (Rp)
                <input className="field" type="number" min="0" step="0.01" value={it.unitCost} onChange={(e)=>setItem(i,{unitCost:Number(e.target.value)})} required />
              </label>
              <label className="field-label">Kedaluwarsa
                <div className="flex gap-2">
                  <input className="field" type="date" value={it.expiresOn} onChange={(e)=>setItem(i,{expiresOn:e.target.value})} required />
                  {items.length>1 ? <button type="button" className="button-secondary px-2" onClick={()=>removeRow(i)} aria-label="Hapus item">x</button> : null}
                </div>
              </label>
            </div>
          ))}
        </div>

        {err ? <p className="notice-error" role="alert">{err}</p> : null}
        <button className="button-primary" disabled={isSubmitting || activeSuppliers.length===0 || activeMedicines.length===0} type="submit">
          {isSubmitting ? "Menyimpan..." : "Simpan penerimaan"}
        </button>
      </form>

      <div className="panel">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="panel-title">Riwayat penerimaan</h3><p className="mt-1 text-sm text-light-on-surface-variant">Klik faktur untuk lihat detail item/batch.</p></div>
          <button className="button-secondary" type="button" onClick={()=>void loadReceipts(page)}>Muat ulang</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Waktu</th><th>Faktur</th><th>Pemasok</th><th>Item</th><th>Total qty</th><th>Dicatat oleh</th></tr></thead>
            <tbody>
              {receipts.map((r)=>(
                <tr key={r.id} className="cursor-pointer hover:bg-light-surface-container-low" onClick={()=>void openDetail(r.id)}>
                  <td className="whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                  <td className="font-semibold text-primary">{r.invoiceNo}</td>
                  <td>{r.supplierName}</td>
                  <td>{r.itemCount}</td>
                  <td>{r.totalQty}</td>
                  <td>{r.receivedByName ?? "-"}</td>
                </tr>
              ))}
              {receipts.length===0 ? <tr><td colSpan={6} className="py-6 text-center text-light-on-surface-variant">Belum ada penerimaan.</td></tr> : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
          <span>Halaman {page} · {total} penerimaan</span>
          <div className="flex gap-2">
            <button className="button-secondary" type="button" disabled={page<=1} onClick={()=>void loadReceipts(page-1)}>Sebelumnya</button>
            <button className="button-secondary" type="button" disabled={page*limit>=total} onClick={()=>void loadReceipts(page+1)}>Berikutnya</button>
          </div>
        </div>

        {selected ? (
          <div className="mt-5 rounded-xl border border-light-outline-variant/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-semibold">Detail penerimaan: {selected.invoiceNo}</h4>
                <p className="text-sm text-light-on-surface-variant">{selected.supplierName} · {formatDateTime(selected.createdAt)} · oleh {selected.receivedByName ?? "-"}</p>
              </div>
              <button className="button-secondary" type="button" onClick={()=>setSelected(null)}>Tutup</button>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Obat</th><th>Batch</th><th>Qty</th><th>Modal/unit</th><th>Expiry</th></tr></thead>
                <tbody>
                  {selected.items.map((it, idx)=>(<tr key={idx}><td>{it.medicineName}</td><td>{it.batchNumber}</td><td>{it.qty} {it.unit}</td><td>{formatCurrency(it.unitCost)}</td><td>{it.expiresOn}</td></tr>))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
