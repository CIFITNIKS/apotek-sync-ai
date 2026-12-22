import { useEffect, useState } from "react";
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
  { key: "master", icon: "medication", label: "Master obat" },
  { key: "receipt", icon: "package", label: "Penerimaan" },
  { key: "stock", icon: "inventory", label: "Stok & batch" },
  { key: "audit", icon: "shield", label: "Aktivitas" },
];

const adminNav: ShellNavItem[] = [
  { key: "dashboard", icon: "dashboard", label: "Dashboard" },
  { key: "sales", icon: "history", label: "Penjualan" },
  { key: "master", icon: "medication", label: "Master obat" },
  { key: "receipt", icon: "package", label: "Penerimaan" },
  { key: "stock", icon: "inventory", label: "Stok & batch" },
  { key: "audit", icon: "shield", label: "Aktivitas" },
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

  useEffect(() => {
    setActiveView(isCashier ? "pos" : "dashboard");
  }, [isCashier, session.user.id]);

  const header = isCashier
    ? activeView === "struk"
      ? {
          eyebrow: "Kasir",
          title: "Struk penjualan",
          description: "Periksa struk transaksi terakhir lalu cetak untuk pelanggan.",
        }
      : activeView === "history"
        ? {
            eyebrow: "Kasir",
            title: "Riwayat penjualan",
            description: "Lihat transaksi yang pernah Anda catat beserta detail itemnya.",
          }
        : {
            eyebrow: "Kasir",
            title: "Transaksi penjualan",
            description:
              "Pilih obat dari kartu, atur keranjang, pilih pembayaran, lalu cetak struk.",
          }
    : activeView === "dashboard"
      ? role === "pemilik"
        ? {
            eyebrow: "Area pemilik",
            title: "Dashboard pemilik",
            description: "Fokus pada omzet, laba, dan keputusan stok penting apotek.",
          }
        : {
            eyebrow: "Area admin",
            title: "Dashboard admin",
            description:
              "Pantau hal penting hari ini: stok menipis, batch kedaluwarsa, dan rekomendasi pengadaan.",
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
              ? "Cari dan periksa transaksi yang sudah tercatat."
              : activeView === "master"
                ? "Kelola kategori, pemasok, dan daftar obat dengan rapi."
                : activeView === "receipt"
                  ? "Catat penerimaan barang per faktur dan batch."
                  : activeView === "audit"
                    ? "Jejak audit tindakan penting: siapa, kapan, dan alasannya."
                    : "Pantau stok tersedia, batch FEFO, dan kedaluwarsa.",
        };

  const realtimeBadge = (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold",
        realtimeStatus === "connected"
          ? "border-light-secondary-container bg-light-secondary-container text-light-on-secondary-container"
          : "border-light-outline-variant/60 bg-light-surface-container-low text-light-on-surface-variant",
      ].join(" ")}
    >
      <span
        className={[
          "size-1.5 rounded-full",
          realtimeStatus === "connected" ? "bg-success" : "bg-warning",
        ].join(" ")}
      />
      {realtimeStatus === "connected" ? "Pembaruan langsung aktif" : "Menyambungkan pembaruan..."}
    </span>
  );

  return (
    <AppShellLayout
      activeKey={activeView}
      items={items}
      onLogout={onLogout}
      onNavigate={setActiveView}
      user={{ name: session.user.name, roleLabel }}
    >
      <PageHeader
        actions={realtimeBadge}
        description={header.description}
        eyebrow={header.eyebrow}
        title={header.title}
      />

      {isCashier ? (
        <>
          <div className={activeView === "history" ? "hidden" : undefined}>
            <CashierPanel
              onNewSale={() => setActiveView("pos")}
              onReceiptReady={() => setActiveView("struk")}
              token={session.accessToken}
              view={activeView === "struk" ? "struk" : "pos"}
            />
          </div>
          {activeView === "history" ? <CashierHistoryPanel token={session.accessToken} /> : null}
        </>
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
