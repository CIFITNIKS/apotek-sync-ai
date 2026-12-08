import { useCallback } from 'react';
import type { ViewProps } from './Dashboard';
import { getAdminDashboard } from './dashboardService';
import { useAsync, State, PartView, Panel, Stat, ExpiryTrack, Unavailable } from './ui';
import type { Part } from './types';

const angka = (p: Part<number>) => (p.status === 'ok' ? p.data : '—');
const gagal = (p: Part<number>) => (p.status === 'error' ? 'Gagal dimuat' : undefined);

export default function AdminDashboard({ token }: ViewProps) {
  const load = useCallback(() => getAdminDashboard(token ?? ''), [token]);
  const { data, error, loading } = useAsync(load);
  return (
    <State loading={loading} error={error}>
      {data && (
        <>
          <dl className="stats">
            <Stat label="Jenis obat" value={angka(data.jenisObat)} hint={gagal(data.jenisObat)} />
            <Stat label="Batch kedaluwarsa" value={angka(data.batchKedaluwarsa)} hint={gagal(data.batchKedaluwarsa) ?? 'Perlu ditarik dari rak'} />
          </dl>
          <div className="grid">
            <Panel title="Mendekati kedaluwarsa" note="Skala 90 hari">
              <PartView part={data.kedaluwarsa}>{(items) => <ExpiryTrack items={items} />}</PartView>
            </Panel>
            <Panel title="Perlu dipesan ulang">
              <Unavailable>Menunggu data stok total dan batas minimum dari backend.</Unavailable>
            </Panel>
            <Panel title="Penerimaan terakhir">
              <Unavailable>Menunggu endpoint daftar penerimaan dari backend.</Unavailable>
            </Panel>
          </div>
        </>
      )}
    </State>
  );
}