import { NavItem, type ShellNavItem } from "../molecules/NavItem";

export type BottomNavProps = {
  items: ShellNavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
};

export function BottomNav({ items, activeKey, onNavigate }: BottomNavProps) {
  const visible = items.filter((item) => !item.disabled).slice(0, 5);

  return (
    <nav className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="pointer-events-auto mx-auto flex max-w-md items-stretch justify-around gap-1 rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-lowest/95 px-2 py-1.5 shadow-[0_18px_44px_rgba(13,80,70,0.22)] backdrop-blur-xl">
        {visible.map((item) => (
          <NavItem
            active={item.key === activeKey}
            icon={item.icon}
            key={item.key}
            label={item.label}
            layoutId="bottom-nav-active"
            onClick={() => onNavigate(item.key)}
            variant="bottom"
          />
        ))}
      </div>
    </nav>
  );
}
