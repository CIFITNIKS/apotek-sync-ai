import { useCallback } from 'react';
import type { ViewProps } from './Dashboard';
import { getCashierDashboard } from './dashboardService';
import { useAsync, State, Panel, Stat, Table, rupiah } from './ui';

export default function CashierDashboard({ token, onNewSale }: ViewProps) {
  const { data, error, loading } = useAsync(useCallback(() => getCashierDashboard(token), [token]));
  return (
    <State loading={loading} error={error}>
      {data && (
        <>
          <div className="cta">
            <button type="button" onClick={onNewSale}>Mulai transaksi baru</button>
            <dl className="stats"><Stat label="Transaksi shift ini" value={data.shift.transaksi} /><Stat label="Total shift ini" value={rupiah(data.shift.total)} /></dl>
          </div>
          <div className="grid">
            <Panel title="Transaksi terakhir">
              <Table empty="Belum ada transaksi di shift ini." rows={data.transaksiTerakhir}
                cols={[{ h: 'Kode', f: (r) => r.kode }, { h: 'Jam', f: (r) => r.jam }, { h: 'Item', num: true, f: (r) => r.item }, { h: 'Total', num: true, f: (r) => rupiah(r.total) }]} />
            </Panel>
            <Panel title="Stok hampir habis" note="Hanya info">
              <Table empty="Tidak ada." rows={data.stokMenipis} cols={[{ h: 'Obat', f: (r) => r.obat }, { h: 'Sisa', num: true, f: (r) => r.stok }]} />
            </Panel>
          </div>
        </>
      )}
    </State>
  );
}
