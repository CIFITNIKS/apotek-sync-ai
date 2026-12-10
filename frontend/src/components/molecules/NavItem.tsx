import type { ReactNode } from "react";
import { Icon, type IconName } from "../atoms/Icon";

export type NavItemProps = {
  icon: IconName;
  label: ReactNode;
  active?: boolean;
  disabled?: boolean;
  badge?: ReactNode;
  onClick?: () => void;
  variant?: "rail" | "top" | "bottom";
};

export type ShellNavItem = {
  key: string;
  icon: IconName;
  label: string;
  disabled?: boolean;
  badge?: ReactNode;
};

export type ShellUser = { name: string; roleLabel: string };

export function NavItem({
  icon,
  label,
  active = false,
  disabled = false,
  badge,
  onClick,
  variant = "rail",
}: NavItemProps) {
  const base =
    "flex items-center gap-3 text-sm font-medium transition duration-120 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary";
  const state = disabled
    ? "cursor-not-allowed text-light-on-surface-variant opacity-50"
    : active
      ? "bg-light-primary-container text-light-on-primary-container shadow-sm"
      : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface";

  const layout =
    variant === "bottom"
      ? "min-w-14 flex-col justify-center gap-1 rounded-lg px-2 py-2 text-[11px]"
      : variant === "top"
        ? "rounded-md px-3 py-2"
        : "w-full rounded-md px-3 py-2.5";

  return (
    <button
      aria-current={active ? "page" : undefined}
      className={[base, state, layout].join(" ")}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon className="size-5 shrink-0" name={icon} />
      <span className={variant === "bottom" ? "leading-tight" : "truncate"}>{label}</span>
      {badge}
    </button>
  );
}
