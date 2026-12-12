import { Icon } from "../atoms/Icon";
import { NavItem, type ShellNavItem, type ShellUser } from "../molecules/NavItem";

export type TopBarProps = {
  items: ShellNavItem[];
  activeKey: string;
  user: ShellUser;
  onNavigate: (key: string) => void;
  onLogout: () => void;
};

export function TopBar({ items, activeKey, user, onNavigate, onLogout }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-light-outline-variant/60 bg-light-surface-container-lowest/95 backdrop-blur lg:hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-light-primary text-light-on-primary">
          <Icon className="size-5" name="medication" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-title-lg font-bold leading-none text-light-on-surface">
            ApotekSync AI
          </p>
          <p className="mt-0.5 truncate text-label-sm text-light-on-surface-variant">
            {user.name} · {user.roleLabel}
          </p>
        </div>
        <button
          className="flex size-10 items-center justify-center rounded-full text-light-on-surface-variant transition duration-120 ease-out hover:bg-light-surface-container-low hover:text-light-on-surface"
          onClick={onLogout}
          title="Keluar"
          type="button"
        >
          <Icon className="size-5" name="logout" />
          <span className="sr-only">Keluar</span>
        </button>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
        {items.map((item) => (
          <div className="shrink-0" key={item.key}>
            <NavItem
              active={item.key === activeKey}
              disabled={item.disabled}
              icon={item.icon}
              label={item.label}
              onClick={() => onNavigate(item.key)}
              variant="top"
            />
          </div>
        ))}
      </nav>
    </header>
  );
}
