import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "../atoms/Icon";

export type NavItemProps = {
  icon: IconName;
  label: ReactNode;
  active?: boolean;
  disabled?: boolean;
  badge?: ReactNode;
  onClick?: () => void;
  variant?: "rail" | "top" | "bottom";
  layoutId?: string;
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
  layoutId,
}: NavItemProps) {
  const reduce = useReducedMotion();
  const base =
    "relative flex items-center gap-3 text-sm font-medium transition duration-120 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary";
  const state = disabled
    ? "cursor-not-allowed text-light-on-surface-variant opacity-50"
    : active
      ? "text-light-primary"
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
      {active && layoutId && !reduce ? (
        <motion.span
          className="absolute inset-0 rounded-md bg-light-secondary-container shadow-sm"
          layoutId={layoutId}
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      ) : active ? (
        <span className="absolute inset-0 rounded-md bg-light-secondary-container shadow-sm" />
      ) : null}
      <Icon className="relative z-[1] size-5 shrink-0" name={icon} />
      <span
        className={["relative z-[1]", variant === "bottom" ? "leading-tight" : "truncate"].join(
          " ",
        )}
      >
        {label}
      </span>
      {badge ? <span className="relative z-[1]">{badge}</span> : null}
    </button>
  );
}
