import { useEffect, useState } from "react";
import { api, type AuditLog } from "../../../api";
import { errorMessage, formatDateTime } from "../../../format";
import { useRealtimeRefresh } from "../../../hooks/useRealtimeUpdates";

const ACTION_LABELS: Record<string,string> = {
  LOGIN_SUCCESS:"Login berhasil", LOGIN_FAILED:"Login gagal",
  CATEGORY_CREATED:"Kategori dibuat", CATEGORY_UPDATED:"Kategori diubah",
  SUPPLIER_CREATED:"Pemasok dibuat", SUPPLIER_UPDATED:"Pemasok diubah",
  MEDICINE_CREATED:"Obat dibuat", MEDICINE_UPDATED:"Obat diubah", MEDICINE_PRICE_UPDATED:"Harga diubah",
  GOODS_RECEIPT_CREATED:"Penerimaan dicatat", STOCK_ADJUSTED:"Stok disesuaikan (opname)",
  SALE_CREATED:"Penjualan dicatat", REPORT_EXPORTED:"Laporan diekspor",
};

export function AuditLogView({ token }: { token: string }) {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const limit = 20;

  async function load(p = page, filters = { action, from, to }) {
    setLoading(true); setError("");
    try {
      const r = await api.listAuditLogs(token, { page: p, limit, action: filters.action || undefined, from: filters.from || undefined, to: filters.to || undefined });
      setItems(r.items); setTotal(r.total); setPage(r.page);
    } catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }
  useRealtimeRefresh(() => load(page));
  useEffect(() => { void load(1); }, []);

  return (
    <div className="panel">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="panel-title">Riwayat aktivitas (audit)</h3>
          <p className="mt-1 text-sm text-light-on-surface-variant">Siapa melakukan apa, kapan, dan alasannya.</p>
        </div>
      </div>
      <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e)=>{e.preventDefault(); void load(1);}}>
        <label className="field-label">Aksi
          <select className="field" value={action} onChange={(e)=>setAction(e.target.value)}>
            <option value="">Semua aksi</option>
            {Object.entries(ACTION_LABELS).map(([k,v])=>(<option key={k} value={k}>{v}</option>))}
          </select>
        </label>
        <label className="field-label">Dari <input className="field" type="date" value={from} onChange={(e)=>setFrom(e.target.value)} /></label>
        <label className="field-label">Sampai <input className="field" type="date" value={to} onChange={(e)=>setTo(e.target.value)} /></label>
        <button className="button-primary" type="submit">Terapkan</button>
        <button className="button-secondary" type="button" onClick={()=>{setAction("");setFrom("");setTo("");void load(1,{action:"",from:"",to:""});}}>Reset</button>
      </form>
      {error ? <p className="notice-error mt-3" role="alert">{error}</p> : null}
      <div className="mt-4 overflow-x-auto">
        <table className="data-table">
          <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Entitas</th><th>Alasan / detail</th></tr></thead>
          <tbody>
            {items.map((l)=>(
              <tr key={l.id}>
                <td className="whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                <td>{l.actorName ?? l.actorId ?? <span className="text-light-on-surface-variant">Sistem</span>}</td>
                <td><span className="status-badge">{ACTION_LABELS[l.action] ?? l.action}</span></td>
                <td>{l.entityType ?? "-"}{l.entityId ? <span className="text-light-on-surface-variant"> #{l.entityId.slice(0,8)}</span> : ""}</td>
                <td className="max-w-[28rem] truncate" title={l.reason ?? ""}>{l.reason ?? (l.metadata ? JSON.stringify(l.metadata) : "-")}</td>
              </tr>
            ))}
            {!loading && items.length===0 ? <tr><td colSpan={5} className="py-6 text-center text-light-on-surface-variant">Belum ada aktivitas.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-light-on-surface-variant">
        <span>Halaman {page} ? {total} catatan</span>
        <div className="flex gap-2">
          <button className="button-secondary" type="button" disabled={page<=1||loading} onClick={()=>void load(page-1)}>Sebelumnya</button>
          <button className="button-secondary" type="button" disabled={page*limit>=total||loading} onClick={()=>void load(page+1)}>Berikutnya</button>
        </div>
      </div>
    </div>
  );
}
