import { useState } from "react";
import type { Session } from "../api";
import { AppShellLayout } from "../components/layouts/AppShellLayout";
import { PageHeader } from "../components/molecules/PageHeader";
import type { ShellNavItem } from "../components/molecules/NavItem";
import ManagerPanel, { type ManagerTab } from "../features/inventory/ManagerPanel";
import CashierPanel from "../features/sales/CashierPanel";
import CashierHistoryPanel from "../features/sales/CashierHistoryPanel";
import { ChatBubble } from "../components/organisms/ChatBubble";
import { useRealtimeUpdates } from "../hooks/useRealtimeUpdates";

const ownerNav: ShellNavItem[] = [
  { key: "dashboard", icon: "dashboard", label: "Dashboard" },
  { key: "sales", icon: "history", label: "Penjualan" },
  { key: "master", icon: "medication", label: "Master data" },
  { key: "receipt", icon: "package", label: "Penerimaan" },
  { key: "stock", icon: "inventory", label: "Stok & Batch" },
  { key: "audit", icon: "shield", label: "Riwayat" },
];

const adminNav: ShellNavItem[] = [
  { key: "dashboard", icon: "dashboard", label: "Dashboard" },
  { key: "sales", icon: "history", label: "Penjualan" },
  { key: "master", icon: "medication", label: "Master data" },
  { key: "receipt", icon: "package", label: "Penerimaan" },
  { key: "stock", icon: "inventory", label: "Stok & Batch" },
  { key: "audit", icon: "shield", label: "Riwayat" },
];

const cashierNav: ShellNavItem[] = [
  { key: "pos", icon: "cart", label: "Transaksi" },
  { key: "struk", icon: "receipt", label: "Struk" },
  { key: "history", icon: "history", label: "Riwayat" },
];

const managerTabKeys: ManagerTab[] = ["dashboard", "sales", "master", "receipt", "stock", "audit"];

function isManagerTab(key: string): key is ManagerTab {
  return managerTabKeys.includes(key as ManagerTab);
}

export function AppShell({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const realtimeStatus = useRealtimeUpdates(session.accessToken);
  const role = session.user.role;
  const isCashier = role === "kasir";
  const items = isCashier ? cashierNav : role === "pemilik" ? ownerNav : adminNav;
  const roleLabel = isCashier ? "Kasir" : role === "pemilik" ? "Pemilik" : "Admin";
  const [activeView, setActiveView] = useState<string>(isCashier ? "pos" : "dashboard");

  const header = isCashier
    ? activeView === "struk"
      ? { eyebrow: "Kasir", title: "Struk penjualan", description: "Struk terakhir pada sesi ini. Cetak saat pelanggan membutuhkannya." }
      : activeView === "history"
        ? { eyebrow: "Kasir", title: "Riwayat penjualan", description: "Riwayat transaksi yang Anda catat." }
        : { eyebrow: "Kasir", title: "Transaksi penjualan", description: "Cari obat, validasi keranjang, lalu simpan penjualan. Cepat dan rapi." }
    : activeView === "dashboard"
      ? role === "pemilik"
        ? {
            eyebrow: "Area pemilik",
            title: "Dashboard pemilik",
            description: "Pantau omzet, saran obat, dan performa apotek dalam satu halaman.",
          }
        : {
            eyebrow: "Area admin",
            title: "Dashboard admin",
            description: "Pantau stok, kedaluwarsa, dan aktivitas operasional hari ini.",
          }
      : {
          eyebrow: "Operasional",
          title:
            activeView === "sales"
              ? "Riwayat penjualan"
              : activeView === "master"
                ? "Master data obat"
                : activeView === "receipt"
                  ? "Penerimaan barang"
                  : activeView === "audit"
                    ? "Riwayat aktivitas"
                    : "Stok & batch",
          description:
            activeView === "sales"
              ? "Lihat riwayat transaksi yang sudah tercatat."
              : activeView === "master"
                ? "Kelola kategori, pemasok, dan daftar obat."
                : activeView === "receipt"
                  ? "Catat penerimaan barang per faktur dan batch."
                  : activeView === "audit"
                    ? "Jejak audit tindakan penting (siapa, kapan, apa) untuk transparansi."
                    : "Pantau stok tersedia, batch FEFO, dan kedaluwarsa.",
        };

  return (
    <AppShellLayout
      activeKey={activeView}
      items={items}
      onLogout={onLogout}
      onNavigate={setActiveView}
      user={{ name: session.user.name, roleLabel }}
    >
      <PageHeader description={header.description} eyebrow={header.eyebrow} title={header.title} />
      <p className="mb-3 text-xs text-light-on-surface-variant" role="status">
        {realtimeStatus === "connected"
          ? "Pembaruan langsung tersambung"
          : "Menyambungkan pembaruan langsung..."}
      </p>
      {isCashier ? (
        activeView === "history" ? (
          <CashierHistoryPanel token={session.accessToken} />
        ) : (
          <CashierPanel
            onNewSale={() => setActiveView("pos")}
            onReceiptReady={() => setActiveView("struk")}
            token={session.accessToken}
            view={activeView === "struk" ? "struk" : "pos"}
          />
        )
      ) : isManagerTab(activeView) ? (
        <ManagerPanel
          activeTab={activeView}
          role={role === "pemilik" ? "pemilik" : "admin"}
          token={session.accessToken}
        />
      ) : null}
      {!isCashier ? <ChatBubble token={session.accessToken} /> : null}
    </AppShellLayout>
  );
}
