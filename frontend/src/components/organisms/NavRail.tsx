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
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-light-outline-variant/50 bg-light-surface-container-lowest/90 px-3 py-5 backdrop-blur lg:flex">
      <div className="flex items-center gap-3 px-3 py-2">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary shadow-[0_8px_18px_rgba(13,90,80,0.22)]">
          <Icon className="size-5" name="medication" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-[17px] font-bold leading-none tracking-[-0.02em] text-light-on-surface">
            ApotekSync
          </p>
          <p className="mt-1 text-[11px] font-medium text-light-on-surface-variant">Apotek Gen Z</p>
        </div>
      </div>

      <p className="mt-8 px-4 text-[10px] font-bold uppercase tracking-[0.16em] text-light-outline">
        Ruang kerja
      </p>
      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto pr-1">
        {items.map((item) => (
          <NavItem
            active={item.key === activeKey}
            disabled={item.disabled}
            icon={item.icon}
            key={item.key}
            label={item.label}
            layoutId="nav-rail-active"
            onClick={() => onNavigate(item.key)}
          />
        ))}
      </nav>

      <div className="mt-4 rounded-2xl border border-light-outline-variant/50 bg-light-surface-container-low p-3">
        {user.roleLabel === "Admin" ? (
          <div className="mb-3 rounded-xl bg-light-tertiary-container px-3 py-2.5">
            <p className="text-[11px] font-bold text-light-on-tertiary-container">Akses Admin</p>
            <p className="mt-1 text-[10px] leading-4 text-light-on-tertiary-container/80">
              Kelola operasional; laba dan margin tetap khusus Pemilik.
            </p>
          </div>
        ) : null}
        <div className="flex items-center gap-3 px-1">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-light-secondary-container text-light-primary">
            <Icon className="size-4" name="user" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-light-on-surface">{user.name}</p>
            <p className="truncate text-[11px] text-light-on-surface-variant">{user.roleLabel}</p>
          </div>
        </div>
        <div className="mt-3">
          <NavItem icon="logout" label="Keluar" onClick={onLogout} variant="rail" />
        </div>
      </div>
    </aside>
  );
}
