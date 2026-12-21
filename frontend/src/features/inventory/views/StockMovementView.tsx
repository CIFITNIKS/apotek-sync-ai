import { useEffect, useState } from "react";
import { api } from "../../../api";
import { errorMessage, formatDateTime } from "../../../format";
import { useRealtimeRefresh } from "../../../hooks/useRealtimeUpdates";

type Movement = { id:string; medicineName:string; batchNumber:string|null; movementType:string; qtyDelta:number; reason:string|null; refType:string|null; actorName:string|null; createdAt:string };

const TYPE_LABELS: Record<string,string> = { in:"Masuk", out:"Keluar", adjust:"Penyesuaian", sale:"Penjualan", void:"Void", opname:"Opname" };

export function StockMovementView({ token, onOpenOpname }: { token: string; onOpenOpname: () => void }) {
  const [items, setItems] = useState<Movement[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const limit = 20;

  async function load(p=page){
    setLoading(true); setError("");
    try { const r = await api.listStockMovements(token, p, limit); setItems(r.items as Movement[]); setTotal(r.total); setPage(r.page); }
    catch(e){ setError(errorMessage(e)); } finally { setLoading(false); }
  }
  useRealtimeRefresh(() => load(page));
  useEffect(()=>{ void load(1); },[]);

  return (
    <div className="panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="panel-title">Riwayat pergerakan stok</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">Setiap perubahan stok tercatat (penerimaan, penjualan, opname).</p>
        </div>
        <button className="button-primary" type="button" onClick={onOpenOpname}>+ Catat opname</button>
      </div>
      {error ? <p className="notice-error mt-3" role="alert">{error}</p> : null}
      <div className="mt-4 overflow-x-auto">
        <table className="data-table">
          <thead><tr><th>Waktu</th><th>Obat</th><th>Batch</th><th>Tipe</th><th>Perubahan</th><th>Alasan</th><th>Oleh</th></tr></thead>
          <tbody>
            {items.map((m)=>(
              <tr key={m.id}>
                <td className="whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                <td className="font-semibold">{m.medicineName}</td>
                <td>{m.batchNumber ?? "-"}</td>
                <td><span className="status-badge">{TYPE_LABELS[m.movementType] ?? m.movementType}</span></td>
                <td className={m.qtyDelta < 0 ? "text-red-600 font-semibold" : "text-emerald-700 font-semibold"}>{m.qtyDelta > 0 ? "+" : ""}{m.qtyDelta}</td>
                <td>{m.reason ?? "-"}</td>
                <td>{m.actorName ?? "-"}</td>
              </tr>
            ))}
            {!loading && items.length===0 ? <tr><td colSpan={7} className="py-6 text-center text-light-on-surface-variant">Belum ada pergerakan.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
        <span>Halaman {page} · {total} pergerakan</span>
        <div className="flex gap-2">
          <button className="button-secondary" type="button" disabled={page<=1||loading} onClick={()=>void load(page-1)}>Sebelumnya</button>
          <button className="button-secondary" type="button" disabled={page*limit>=total||loading} onClick={()=>void load(page+1)}>Berikutnya</button>
        </div>
      </div>
    </div>
  );
}
