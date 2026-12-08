import { useCallback } from 'react';
import type { ViewProps } from './Dashboard';
import { getAdminDashboard } from './dashboardService';
import { useAsync, State, Panel, Stat, ExpiryTrack, Table, tgl } from './ui';

export default function AdminDashboard({ token }: ViewProps) {
  const { data, error, loading } = useAsync(useCallback(() => getAdminDashboard(token), [token]));
  return (
    <State loading={loading} error={error}>
      {data && (
        <>
          <dl className="stats">
            <Stat label="Jenis obat" value={data.ringkas.totalObat} />
            <Stat label="Batch aktif" value={data.ringkas.batchAktif} />
            <Stat label="Penerimaan bulan ini" value={data.ringkas.penerimaanBulanIni} />
            <Stat label="Batch kedaluwarsa" value={data.ringkas.batchKedaluwarsa} hint="Perlu ditarik dari rak" />
          </dl>
          <div className="grid">
            <Panel title="Perlu dipesan ulang">
              <Table empty="Tidak ada stok di bawah minimum." rows={data.stokMenipis}
                cols={[{ h: 'Obat', f: (r) => r.obat }, { h: 'Stok', num: true, f: (r) => `${r.stok}/${r.minimum}` }, { h: 'Pemasok', f: (r) => r.pemasok }]} />
            </Panel>
            <Panel title="Mendekati kedaluwarsa"><ExpiryTrack items={data.kedaluwarsa} /></Panel>
            <Panel title="Penerimaan terakhir">
              <Table empty="Belum ada penerimaan." rows={data.penerimaanTerakhir}
                cols={[{ h: 'Faktur', f: (r) => r.faktur }, { h: 'Pemasok', f: (r) => r.pemasok }, { h: 'Item', num: true, f: (r) => r.item }, { h: 'Tanggal', num: true, f: (r) => tgl(r.tanggal) }]} />
            </Panel>
          </div>
        </>
      )}
    </State>
  );
}
