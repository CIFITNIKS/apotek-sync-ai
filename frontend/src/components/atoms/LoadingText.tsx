import type { ReactNode } from "react";

export function LoadingText({
  children = "Memuat data...",
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <p className={["text-sm text-light-on-surface-variant", className].filter(Boolean).join(" ")}>
      {children}
    </p>
  );
}
