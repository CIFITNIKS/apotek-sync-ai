import type { ReactNode } from "react";

export type NoticeProps = {
  tone: "error" | "success";
  children: ReactNode;
  className?: string;
};

export function Notice({ tone, children, className = "" }: NoticeProps) {
  return (
    <p
      className={[tone === "error" ? "notice-error" : "notice-success", className]
        .filter(Boolean)
        .join(" ")}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}
