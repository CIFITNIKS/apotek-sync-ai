import type { ReactNode } from "react";

export function EmptyState({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={["py-6 text-center text-sm text-light-outline", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </p>
  );
}
