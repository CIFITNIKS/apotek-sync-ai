import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-light-surface-container-highest text-light-on-surface-variant",
  success: "bg-light-secondary-container text-light-primary",
  warning: "status-warning",
  danger: "status-danger",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={["status-badge", toneClasses[tone], className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}
