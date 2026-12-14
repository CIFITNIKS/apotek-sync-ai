import type { ReactNode } from "react";

export type DataTableProps = {
  minWidth?: string;
  wrapperClassName?: string;
  children: ReactNode;
};

export function DataTable({ minWidth, wrapperClassName = "", children }: DataTableProps) {
  return (
    <div
      className={["overflow-x-auto", wrapperClassName].filter(Boolean).join(" ")}
      style={minWidth ? { minWidth } : undefined}
    >
      <table className="data-table">{children}</table>
    </div>
  );
}
