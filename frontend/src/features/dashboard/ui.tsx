import { useEffect, useState, type ReactNode } from 'react';
import type { BatchED, Part } from './types';

export const rupiah = (n: number) => 'Rp' + Number(n).toLocaleString('id-ID');
export const tgl = (s: string) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
export const sisaHari = (ed: string) => Math.ceil((new Date(ed).getTime() - Date.now()) / 864e5);

interface AsyncState<T> { data: T | null; error: Error | null; loading: boolean }

export function useAsync<T>(fn: () => Promise<T>): AsyncState<T> {
  const [s, setS] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    setS({ data: null, error: null, loading: true });
    fn()
      .then((data) => { if (live) setS({ data, error: null, loading: false }); })
      .catch((e: unknown) => {
        if (live) setS({ data: null, error: e instanceof Error ? e : new Error('Terjadi kesalahan'), loading: false });
      });
    return () => { live = false; };
  }, [fn]);
  return s;
}

export function State({ loading, error, children }: { loading: boolean; error: Error | null; children: ReactNode }) {
  if (loading) return <p className="state" role="status">Memuat data…</p>;
  if (error) return <p className="state err" role="alert">{error.message}. Muat ulang halaman untuk mencoba lagi.</p>;
  return <>{children}</>;
}

export const Panel = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section className="panel">
    <header><h2>{title}</h2>{note && <span>{note}</span>}</header>
    {children}
  </section>
);

export const Stat = ({ label, value, hint }: { label: string; value: string | number; hint?: string }) => (
  <div className="stat"><dt>{label}</dt><dd>{value}</dd>{hint && <small>{hint}</small>}</div>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export function SalesBars({ data }: { data: { tanggal: string; omzet: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.omzet));
  return (
    <div className="bars" role="img" aria-label="Omzet 7 hari terakhir">
      {data.map((d, i) => (
        <div key={d.tanggal} className="bar">
          <i className={i === data.length - 1 ? 'today' : ''} style={{ height: `${(d.omzet / max) * 100}%` }} title={rupiah(d.omzet)} />
          <span>{tgl(d.tanggal)}</span>
        </div>
      ))}
    </div>
  );
}

// Elemen utama dashboard: sisa umur tiap batch dalam skala 90 hari.
export function ExpiryTrack({ items }: { items: BatchED[] }) {
  if (!items.length) return <Empty>Tidak ada batch yang kedaluwarsa dalam 90 hari.</Empty>;
  return (
    <ul className="expiry">
      {items.map((b) => {
        const d = sisaHari(b.ed);
        const gone = b.expired || d <= 0;
        const level = gone || d <= 30 ? 'hot' : d <= 60 ? 'warm' : 'ok';
        return (
          <li key={`${b.obat}-${b.batch}`}>
            <div><strong>{b.obat}</strong><small>Batch {b.batch} · sisa {b.sisa}</small></div>
            <div className="track" aria-hidden="true"><i className={level} style={{ width: `${gone ? 4 : Math.max(4, Math.min(100, (d / 90) * 100))}%` }} /></div>
            <b className={level}>{gone ? 'Sudah ED' : `${d} hari`}</b>
          </li>
        );
      })}
    </ul>
  );
}

interface Col<T> { h: string; num?: boolean; f: (r: T) => ReactNode }
export function Table<T>({ cols, rows, empty }: { cols: Col<T>[]; rows: T[]; empty: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="scroll"><table>
      <thead><tr>{cols.map((c) => <th key={c.h} className={c.num ? 'num' : ''}>{c.h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.h} className={c.num ? 'num' : ''}>{c.f(r)}</td>)}</tr>)}</tbody>
    </table></div>
  );
}

export function PartView<T>({ part, children }: { part: Part<T>; children: (d: T) => ReactNode }) {
  if (part.status === 'ok') return <>{children(part.data)}</>;
  return <p className="state err" role="alert">{part.message}</p>;
}

export const Unavailable = ({ children }: { children: ReactNode }) => (
  <p className="empty">Belum tersedia. {children}</p>
);