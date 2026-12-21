import type { ReactNode } from "react";

export type NoticeProps = {
  tone: "error" | "success" | "warning";
  children: ReactNode;
  className?: string;
};

export function Notice({ tone, children, className = "" }: NoticeProps) {
  const toneClass =
    tone === "error" ? "notice-error" : tone === "warning" ? "notice-warning" : "notice-success";
  return (
    <p className={[toneClass, className].filter(Boolean).join(" ")} role={tone === "success" ? "status" : "alert"}>
      {children}
    </p>
  );
}
