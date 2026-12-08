import { useCallback } from 'react';
import type { ViewProps } from './Dashboard';
import { getOwnerDashboard } from './dashboardService';
import { useAsync, State, Panel, Stat, SalesBars, ExpiryTrack, Table, rupiah, tgl } from './ui';

export default function OwnerDashboard({ token }: ViewProps) {
  const { data, error, loading } = useAsync(useCallback(() => getOwnerDashboard(token), [token]));
  return (
    <State loading={loading} error={error}>
      {data && (() => {
        const { kpi } = data;
        const delta = Math.round(((kpi.omzetHariIni - kpi.omzetKemarin) / kpi.omzetKemarin) * 100);
        return (
          <>
            <dl className="stats">
              <Stat label="Omzet hari ini" value={rupiah(kpi.omzetHariIni)} hint={`${delta >= 0 ? '+' : ''}${delta}% dari kemarin`} />
              <Stat label="Laba kotor hari ini" value={rupiah(kpi.labaHariIni)} />
              <Stat label="Transaksi" value={kpi.transaksiHariIni} />
            </dl>
            <div className="grid">
              <Panel title="Batch yang perlu dijual lebih dulu" note="Skala 90 hari"><ExpiryTrack items={data.kedaluwarsa} /></Panel>
              <Panel title="Omzet 7 hari"><SalesBars data={data.penjualan7Hari} /></Panel>
              <Panel title="Stok di bawah minimum">
                <Table empty="Semua stok di atas minimum." rows={data.stokMenipis}
                  cols={[{ h: 'Obat', f: (r) => r.obat }, { h: 'Stok', num: true, f: (r) => r.stok }, { h: 'Minimum', num: true, f: (r) => r.minimum }]} />
              </Panel>
              <Panel title="Perubahan harga terbaru">
                <Table empty="Belum ada perubahan harga." rows={data.perubahanHarga}
                  cols={[{ h: 'Obat', f: (r) => r.obat }, { h: 'Harga', num: true, f: (r) => `${rupiah(r.lama)} → ${rupiah(r.baru)}` }, { h: 'Tanggal', num: true, f: (r) => tgl(r.tanggal) }]} />
              </Panel>
            </div>
            <Panel title="Asisten insight"><p className="empty">Tanya angka operasional di sini setelah layanan AI tersambung.</p></Panel>
          </>
        );
      })()}
    </State>
  );
}
