import type { ReactNode } from "react";
import { Icon } from "../atoms/Icon";

export type AuthCardProps = { title: ReactNode; subtitle?: ReactNode; children: ReactNode };

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 lg:hidden">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-light-primary text-light-on-primary shadow-sm">
            <Icon name="medication" className="size-5" />
          </span>
          <div>
            <span className="block font-display text-title-lg font-bold text-light-on-surface">
              ApotekSync AI
            </span>
            <span className="text-label-sm font-medium text-light-on-surface-variant">
              Apotek Gen Z
            </span>
          </div>
        </div>
      </div>
      <div className="mb-7">
        <p className="eyebrow">Ruang kerja apotek</p>
        <h1 className="mt-4 font-display text-[30px] font-bold leading-9 tracking-[-0.035em] text-light-on-surface">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2 text-sm leading-6 text-light-on-surface-variant">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </div>
  );
}
