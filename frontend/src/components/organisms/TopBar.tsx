import { Icon } from "../atoms/Icon";
import { NavItem, type ShellNavItem, type ShellUser } from "../molecules/NavItem";

export type TopBarProps = {
  items: ShellNavItem[];
  activeKey: string;
  user: ShellUser;
  onNavigate: (key: string) => void;
  onOpenGuide: () => void;
  onLogout: () => void;
};

export function TopBar({
  items,
  activeKey,
  user,
  onNavigate,
  onOpenGuide,
  onLogout,
}: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-light-outline-variant/50 bg-light-surface-container-lowest/85 backdrop-blur-xl lg:hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-light-primary text-light-on-primary shadow-[0_8px_18px_rgba(13,90,80,0.22)]">
          <Icon className="size-5" name="medication" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-bold leading-none text-light-on-surface">
            ApotekSync
          </p>
          <p className="mt-1 truncate text-[11px] text-light-on-surface-variant">
            {user.name} · {user.roleLabel}
          </p>
        </div>
        <button
          aria-label="Buka panduan cepat"
          className="flex size-9 items-center justify-center rounded-full border border-light-outline-variant/60 bg-light-surface-container-low text-light-primary transition hover:border-light-primary/30 hover:bg-light-secondary-container"
          onClick={onOpenGuide}
          title="Panduan cepat"
          type="button"
        >
          <Icon className="size-[18px]" name="info" />
        </button>
        <button
          className="flex size-9 items-center justify-center rounded-full text-light-on-surface-variant transition hover:bg-light-surface-container-low hover:text-light-on-surface"
          onClick={onLogout}
          title="Keluar"
          type="button"
        >
          <Icon className="size-[18px]" name="logout" />
          <span className="sr-only">Keluar</span>
        </button>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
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
