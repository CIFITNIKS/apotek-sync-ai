import type { ViewProps } from './Dashboard';
import { Panel, Unavailable } from './ui';

export default function CashierDashboard({ onNewSale }: ViewProps) {
  return (
    <>
      <div className="cta">
        <button type="button" onClick={onNewSale} disabled={!onNewSale}>Mulai transaksi baru</button>
      </div>
      <div className="grid">
        <Panel title="Transaksi shift ini">
          <Unavailable>Menunggu endpoint daftar penjualan dari backend.</Unavailable>
        </Panel>
        <Panel title="Stok hampir habis" note="Hanya info">
          <Unavailable>Menunggu data stok total dan batas minimum dari backend.</Unavailable>
        </Panel>
      </div>
    </>
  );
}