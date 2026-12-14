import type { ReactNode } from "react";

export type PanelProps = {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Panel({ title, description, actions, className = "", children }: PanelProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <section className={["panel", className].filter(Boolean).join(" ")}>
      {hasHeader ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title ? <h3 className="panel-title">{title}</h3> : null}
            {description ? (
              <p className="mt-1 text-sm leading-6 text-light-on-surface-variant">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
