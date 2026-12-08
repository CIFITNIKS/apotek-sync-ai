import { useCallback } from 'react';
import type { ViewProps } from './Dashboard';
import { getOwnerDashboard } from './dashboardService';
import { useAsync, State, PartView, Panel, Stat, SalesBars, ExpiryTrack, Unavailable, rupiah } from './ui';
import type { SumberData } from './types';

const SUMBER: Record<SumberData, string> = {
  synthetic: 'Data sintetis (demo)',
  operational: 'Data operasional',
  mixed: 'Campuran data sintetis dan operasional',
  empty: 'Belum ada transaksi pada 7 hari terakhir',
};

export default function OwnerDashboard({ token }: ViewProps) {
  const load = useCallback(() => getOwnerDashboard(token ?? ''), [token]);
  const { data, error, loading } = useAsync(load);
  return (
    <State loading={loading} error={error}>
      {data && (
        <>
          <PartView part={data.kpi}>
            {(k) => {
              const delta = k.omzetKemarin > 0 ? Math.round(((k.omzetHariIni - k.omzetKemarin) / k.omzetKemarin) * 100) : null;
              return (
                <>
                  <dl className="stats">
                    <Stat label="Omzet hari ini" value={rupiah(k.omzetHariIni)} hint={delta === null ? undefined : `${delta >= 0 ? '+' : ''}${delta}% dari kemarin`} />
                    <Stat label="Laba kotor hari ini" value={rupiah(k.labaHariIni)} />
                    <Stat label="Transaksi" value={k.transaksiHariIni} />
                  </dl>
                  <p className="empty" style={{ marginBottom: '1rem' }}>{SUMBER[k.sumber]}</p>
                </>
              );
            }}
          </PartView>
          <div className="grid">
            <Panel title="Batch yang perlu dijual lebih dulu" note="Skala 90 hari">
              <PartView part={data.kedaluwarsa}>{(items) => <ExpiryTrack items={items} />}</PartView>
            </Panel>
            <Panel title="Omzet 7 hari">
              <PartView part={data.penjualan7Hari}>{(d) => <SalesBars data={d} />}</PartView>
            </Panel>
            <Panel title="Stok di bawah minimum">
              <Unavailable>Menunggu data stok total dan batas minimum dari backend.</Unavailable>
            </Panel>
            <Panel title="Perubahan harga terbaru">
              <Unavailable>Riwayat harga saat ini hanya per obat; menunggu endpoint riwayat terbaru.</Unavailable>
            </Panel>
          </div>
          <Panel title="Asisten insight"><p className="empty">Tanya angka operasional di sini setelah layanan AI tersambung.</p></Panel>
        </>
      )}
    </State>
  );
}