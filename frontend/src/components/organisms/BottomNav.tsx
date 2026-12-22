import { NavItem, type ShellNavItem } from "../molecules/NavItem";

export type BottomNavProps = {
  items: ShellNavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
};

export function BottomNav({ items, activeKey, onNavigate }: BottomNavProps) {
  const visible = items.filter((item) => !item.disabled).slice(0, 5);

  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-light-outline-variant/50 bg-light-surface-container-lowest/90 px-2 py-1.5 backdrop-blur-xl md:hidden">
      <div className="mx-auto flex max-w-lg items-stretch justify-around gap-1">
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
