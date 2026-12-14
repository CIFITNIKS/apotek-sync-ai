// @ts-ignore -- handled by the Vite bundler
import './dashboard.css';
import type { ComponentType } from 'react';
import type { Role } from './types';
import OwnerDashboard from './OwnerDashboard';
import AdminDashboard from './AdminDashboard';
import CashierDashboard from './CashierDashboard';

export interface ViewProps { token?: string; onNewSale?: () => void }

const VIEWS: Record<Role, ComponentType<ViewProps>> = { pemilik: OwnerDashboard, admin: AdminDashboard, kasir: CashierDashboard };
const TITLES: Record<Role, string> = { pemilik: 'Ringkasan usaha', admin: 'Stok dan penerimaan', kasir: 'Shift hari ini' };

export default function Dashboard({ role, token, onNewSale }: { role: Role } & ViewProps) {
  const View = VIEWS[role];
  if (!View) return <p className="state err" role="alert">Peran tidak dikenali. Hubungi Pemilik.</p>;
  return (
    <main className="dash">
      <h1>{TITLES[role]}</h1>
      <View token={token} onNewSale={onNewSale} />
    </main>
  );
}
