import type { ReactNode } from "react";
import { BottomNav } from "../organisms/BottomNav";
import { NavRail, type NavRailProps } from "../organisms/NavRail";
import { TopBar } from "../organisms/TopBar";

export type AppShellLayoutProps = {
  items: NavRailProps["items"];
  activeKey: string;
  user: NavRailProps["user"];
  onNavigate: (key: string) => void;
  onLogout: () => void;
  children: ReactNode;
};

export function AppShellLayout({
  items,
  activeKey,
  user,
  onNavigate,
  onLogout,
  children,
}: AppShellLayoutProps) {
  return (
    <div className="flex min-h-screen bg-light-background">
      <NavRail
        activeKey={activeKey}
        items={items}
        onLogout={onLogout}
        onNavigate={onNavigate}
        user={user}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeKey={activeKey}
          items={items}
          onLogout={onLogout}
          onNavigate={onNavigate}
          user={user}
        />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-[1280px] px-4 pb-8 text-xs leading-5 text-light-on-surface-variant sm:px-6 lg:px-8">
          Data demo yang ditandai SINTETIS bukan data aktual Apotek Gen Z. AI belum terhubung dan
          aplikasi tidak memberikan saran diagnosis, terapi, atau dosis.
        </footer>
        <BottomNav activeKey={activeKey} items={items} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
