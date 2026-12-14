import type { ReactNode } from "react";
import { Icon } from "../atoms/Icon";

export type AuthCardProps = { title: ReactNode; subtitle?: ReactNode; children: ReactNode };

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-lowest p-6 shadow-[0_20px_50px_rgba(0,73,65,0.10)] sm:p-8">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-light-primary text-light-on-primary shadow-sm">
            <Icon name="medication" className="size-5" />
          </span>
          <div>
            <span className="block font-display text-title-lg font-bold text-light-on-surface">
              ApotekSync AI
            </span>
            <span className="text-label-sm text-light-on-surface-variant">Apotek Gen Z</span>
          </div>
        </div>
        <h1 className="mt-6 font-display text-headline-md font-semibold text-light-on-surface">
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
