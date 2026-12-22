import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  const reduce = useReducedMotion();
  return (
    <div className="flex min-h-screen bg-light-background">
      <div className="no-print">
        <NavRail
          activeKey={activeKey}
          items={items}
          onLogout={onLogout}
          onNavigate={onNavigate}
          user={user}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeKey={activeKey}
          items={items}
          onLogout={onLogout}
          onNavigate={onNavigate}
          user={user}
        />
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 pb-28 sm:px-6 md:pb-10 lg:px-10 lg:py-9">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeKey}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="no-print mx-auto w-full max-w-[1380px] px-4 pb-28 text-[11px] leading-5 text-light-on-surface-variant sm:px-6 md:pb-8 lg:px-10">
          Asisten AI membantu analisis operasional non-klinis dan bukan sumber angka utama.
        </footer>
        <BottomNav activeKey={activeKey} items={items} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
