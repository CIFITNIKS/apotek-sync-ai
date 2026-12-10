import { Icon } from "../atoms/Icon";
import { NavItem, type ShellNavItem, type ShellUser } from "../molecules/NavItem";

export type NavRailProps = {
  items: ShellNavItem[];
  activeKey: string;
  user: ShellUser;
  onNavigate: (key: string) => void;
  onLogout: () => void;
};

export function NavRail({ items, activeKey, user, onNavigate, onLogout }: NavRailProps) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-light-outline-variant/60 bg-light-surface-container-lowest lg:flex">
      <div className="flex items-center gap-2 px-5 py-6">
        <span className="flex size-9 items-center justify-center rounded-lg bg-light-primary-container text-light-primary">
          <Icon className="size-5" name="inventory" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-title-lg font-bold leading-none text-light-on-surface">
            ApotekSync AI
          </p>
          <p className="mt-1 text-label-sm text-light-on-surface-variant">Dashboard operasional</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {items.map((item) => (
          <NavItem
            active={item.key === activeKey}
            disabled={item.disabled}
            icon={item.icon}
            key={item.key}
            label={item.label}
            onClick={() => onNavigate(item.key)}
          />
        ))}
      </nav>

      <div className="border-t border-light-outline-variant/60 px-3 py-4">
        <div className="flex items-center gap-3 px-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-light-secondary-container text-light-primary">
            <Icon className="size-4" name="user" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-light-on-surface">{user.name}</p>
            <p className="truncate text-label-sm text-light-on-surface-variant">{user.roleLabel}</p>
          </div>
        </div>
        <div className="mt-2">
          <NavItem icon="logout" label="Keluar" onClick={onLogout} variant="rail" />
        </div>
      </div>
    </aside>
  );
}
