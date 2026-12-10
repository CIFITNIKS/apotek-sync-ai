export type Role = 'pemilik' | 'admin' | 'kasir';

// Setiap panel dimuat sendiri-sendiri supaya satu kegagalan tidak mematikan dashboard.
export type Part<T> = { status: 'ok'; data: T } | { status: 'error'; message: string };

export interface BatchED { obat: string; batch: string; ed: string; sisa: number; expired: boolean }
export type SumberData = 'synthetic' | 'operational' | 'mixed' | 'empty';

export interface OwnerData {
  kpi: Part<{ omzetHariIni: number; labaHariIni: number; transaksiHariIni: number; omzetKemarin: number; sumber: SumberData }>;
  penjualan7Hari: Part<{ tanggal: string; omzet: number }[]>;
  kedaluwarsa: Part<BatchED[]>;
}
export interface AdminData {
  jenisObat: Part<number>;
  batchKedaluwarsa: Part<number>;
  kedaluwarsa: Part<BatchED[]>;
}