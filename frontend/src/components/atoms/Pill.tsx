import type { ReactNode } from "react";

export type PillProps = {
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
};

export function Pill({ active = false, disabled = false, onClick, children }: PillProps) {
  return (
    <button
      aria-pressed={active}
      className={active ? "tab-button tab-button-active" : "tab-button"}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
