export type Role = 'pemilik' | 'admin' | 'kasir';
export interface BatchED { obat: string; batch: string; ed: string; sisa: number }
export interface StokMenipis { obat: string; stok: number; minimum: number }
export interface OwnerData {
  kpi: { omzetHariIni: number; labaHariIni: number; transaksiHariIni: number; omzetKemarin: number };
  penjualan7Hari: { tanggal: string; omzet: number }[];
  kedaluwarsa: BatchED[];
  stokMenipis: StokMenipis[];
  perubahanHarga: { obat: string; lama: number; baru: number; tanggal: string }[];
}
export interface AdminData {
  ringkas: { totalObat: number; batchAktif: number; penerimaanBulanIni: number; batchKedaluwarsa: number };
  stokMenipis: (StokMenipis & { pemasok: string })[];
  kedaluwarsa: BatchED[];
  penerimaanTerakhir: { faktur: string; pemasok: string; item: number; tanggal: string }[];
}
export interface CashierData {
  shift: { transaksi: number; total: number };
  transaksiTerakhir: { kode: string; jam: string; item: number; total: number }[];
  stokMenipis: { obat: string; stok: number }[];
}
