import type { ReactNode } from "react";
import { EmptyState } from "../atoms/EmptyState";
import { LoadingText } from "../atoms/LoadingText";
import { Panel } from "./Panel";

export type DataPanelProps = {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: ReactNode;
  className?: string;
  table: ReactNode;
  footer?: ReactNode;
};

export function DataPanel({
  title,
  description,
  actions,
  toolbar,
  isLoading = false,
  isEmpty = false,
  emptyMessage = "Belum ada data.",
  className = "",
  table,
  footer,
}: DataPanelProps) {
  return (
    <Panel actions={actions} className={className} description={description} title={title}>
      {toolbar ? <div className="mb-4">{toolbar}</div> : null}
      {isLoading ? <LoadingText /> : isEmpty ? <EmptyState>{emptyMessage}</EmptyState> : table}
      {footer && !isLoading && !isEmpty ? <div className="mt-4">{footer}</div> : null}
    </Panel>
  );
}
