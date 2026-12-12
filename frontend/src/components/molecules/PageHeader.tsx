import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export type PageHeaderProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = "",
}: PageHeaderProps) {
  const reduce = useReducedMotion();
  const cls = ["mb-6 flex flex-wrap items-end justify-between gap-4", className]
    .filter(Boolean)
    .join(" ");
  const inner = (
    <>
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="page-title mt-1">{title}</h2>
        {description ? (
          <p className="mt-2 max-w-prose text-sm leading-6 text-light-on-surface-variant">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </>
  );
  if (reduce) return <header className={cls}>{inner}</header>;
  return (
    <motion.header
      animate={{ opacity: 1, y: 0 }}
      className={cls}
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28 }}
    >
      {inner}
    </motion.header>
  );
}
