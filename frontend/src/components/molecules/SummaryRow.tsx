import type { ReactNode } from "react";

export type SummaryRowProps = {
  label: ReactNode;
  value: ReactNode;
  strong?: boolean;
  className?: string;
};

export function SummaryRow({ label, value, strong = false, className = "" }: SummaryRowProps) {
  return (
    <div
      className={["flex justify-between gap-3", strong ? "text-base" : "text-sm", className]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={strong ? "font-semibold" : "text-light-on-surface-variant"}>{label}</span>
      <span className={strong ? "font-bold" : "font-semibold"}>{value}</span>
    </div>
  );
}
