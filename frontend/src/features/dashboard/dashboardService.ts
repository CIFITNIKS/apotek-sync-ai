import { api } from '../../api';
import type { AdminData, BatchED, OwnerData, Part, SumberData } from './types';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayIso = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return iso(d); };

async function part<T>(p: Promise<T>): Promise<Part<T>> {
  try { return { status: 'ok', data: await p }; }
  catch (e) { return { status: 'error', message: e instanceof Error ? e.message : 'Gagal memuat data' }; }
}
function mapPart<T, U>(p: Part<T>, f: (t: T) => U): Part<U> {
  return p.status === 'ok' ? { status: 'ok', data: f(p.data) } : p;
}

const toBatches = (r: { items: { medicineName: string; batchNumber: string; qtyOnHand: number; expiresOn: string; isExpired: boolean }[] }): BatchED[] =>
  r.items
    .map((b) => ({ obat: b.medicineName, batch: b.batchNumber, ed: b.expiresOn, sisa: b.qtyOnHand, expired: b.isExpired }))
    .sort((a, b) => a.ed.localeCompare(b.ed));

function gabungSumber(list: SumberData[]): SumberData {
  const s = new Set(list.filter((x) => x !== 'empty'));
  return s.size === 0 ? 'empty' : s.size === 1 ? [...s][0] : 'mixed';
}

// Ringkasan penjualan hanya tersedia agregat per rentang, jadi 7 hari = 7 panggilan (from=to=hari itu).
export async function getOwnerDashboard(token: string): Promise<OwnerData> {
  const days = [-6, -5, -4, -3, -2, -1, 0].map(dayIso);
  const [sales, exp] = await Promise.all([
    part(Promise.all(days.map((d) => api.getSalesSummary(token, d, d)))),
    part(api.listExpiringBatches(token, 90)),
  ]);
  return {
    kpi: mapPart(sales, (s) => ({
      omzetHariIni: s[6].revenue,
      labaHariIni: s[6].grossProfit,
      transaksiHariIni: s[6].transactionCount,
      omzetKemarin: s[5].revenue,
      sumber: gabungSumber(s.map((x) => x.dataSource)),
    })),
    penjualan7Hari: mapPart(sales, (s) => s.map((x, i) => ({ tanggal: days[i], omzet: x.revenue }))),
    kedaluwarsa: mapPart(exp, toBatches),
  };
}

export async function getAdminDashboard(token: string): Promise<AdminData> {
  const [meds, exp] = await Promise.all([part(api.listMedicines(token)), part(api.listExpiringBatches(token, 90))]);
  return {
    jenisObat: mapPart(meds, (m) => m.total),
    batchKedaluwarsa: mapPart(exp, (e) => e.items.filter((b) => b.isExpired).length),
    kedaluwarsa: mapPart(exp, toBatches),
  };
}