/// <reference types="vite/client" />
import type { OwnerData, AdminData, CashierData } from './types';

// Lapisan data dashboard. Selama VITE_USE_MOCK !== 'false', data berasal dari mock di bawah.
// Saat backend siap: set VITE_USE_MOCK=false dan cocokkan path + bentuk respons (lihat TODO).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

async function get<T>(path: string, mock: T, token?: string): Promise<T> {
  if (USE_MOCK) return new Promise<T>((r) => setTimeout(() => r(mock), 350));
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token ?? ''}` },
  });
  if (!res.ok) throw new Error(`Gagal memuat data (${res.status})`);
  return (await res.json()) as T;
}

// TODO: samakan path & field dengan kontrak API backend.
export const getOwnerDashboard = (token?: string) =>
  get<OwnerData>('/dashboard/owner', {
    kpi: { omzetHariIni: 4820000, labaHariIni: 1190000, transaksiHariIni: 63, omzetKemarin: 4410000 },
    penjualan7Hari: [
      { tanggal: day(-6), omzet: 3900000 }, { tanggal: day(-5), omzet: 4150000 },
      { tanggal: day(-4), omzet: 3600000 }, { tanggal: day(-3), omzet: 5020000 },
      { tanggal: day(-2), omzet: 4480000 }, { tanggal: day(-1), omzet: 4410000 },
      { tanggal: day(0), omzet: 4820000 },
    ],
    kedaluwarsa: [
      { obat: 'Amoxicillin 500 mg', batch: 'AX2309', ed: day(12), sisa: 40 },
      { obat: 'Vitamin C 500 mg', batch: 'VC2401', ed: day(26), sisa: 120 },
      { obat: 'Paracetamol 500 mg', batch: 'PR2406', ed: day(48), sisa: 300 },
      { obat: 'Antasida DOEN', batch: 'AN2410', ed: day(71), sisa: 85 },
    ],
    stokMenipis: [
      { obat: 'Paracetamol 500 mg', stok: 24, minimum: 100 },
      { obat: 'Oralit', stok: 9, minimum: 30 },
    ],
    perubahanHarga: [
      { obat: 'Vitamin C 500 mg', lama: 1800, baru: 2000, tanggal: day(-2) },
      { obat: 'Antasida DOEN', lama: 600, baru: 650, tanggal: day(-5) },
    ],
  }, token);

export const getAdminDashboard = (token?: string) =>
  get<AdminData>('/dashboard/admin', {
    ringkas: { totalObat: 214, batchAktif: 389, penerimaanBulanIni: 17, batchKedaluwarsa: 2 },
    stokMenipis: [
      { obat: 'Paracetamol 500 mg', stok: 24, minimum: 100, pemasok: 'PBF Sehat Jaya' },
      { obat: 'Oralit', stok: 9, minimum: 30, pemasok: 'PBF Mitra Medika' },
    ],
    kedaluwarsa: [
      { obat: 'Amoxicillin 500 mg', batch: 'AX2309', ed: day(12), sisa: 40 },
      { obat: 'Vitamin C 500 mg', batch: 'VC2401', ed: day(26), sisa: 120 },
    ],
    penerimaanTerakhir: [
      { faktur: 'INV-0412', pemasok: 'PBF Sehat Jaya', item: 8, tanggal: day(-1) },
      { faktur: 'INV-0409', pemasok: 'PBF Mitra Medika', item: 5, tanggal: day(-4) },
    ],
  }, token);

export const getCashierDashboard = (token?: string) =>
  get<CashierData>('/dashboard/cashier', {
    shift: { transaksi: 21, total: 1735000 },
    transaksiTerakhir: [
      { kode: 'TRX-0631', jam: '14:52', item: 3, total: 48500 },
      { kode: 'TRX-0630', jam: '14:41', item: 1, total: 12000 },
      { kode: 'TRX-0629', jam: '14:20', item: 5, total: 96000 },
    ],
    stokMenipis: [{ obat: 'Oralit', stok: 9 }, { obat: 'Paracetamol 500 mg', stok: 24 }],
  }, token);
