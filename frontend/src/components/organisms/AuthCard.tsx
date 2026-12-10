import type { ReactNode } from "react";

export type AuthCardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
};

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-lowest p-6 shadow-[0_16px_40px_rgba(0,73,65,0.08)] sm:p-8">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-light-primary-container text-light-primary">
            <svg
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
              <path d="M4 7.5l8 4.5 8-4.5" />
              <path d="M12 12v9" />
            </svg>
          </span>
          <span className="font-display text-title-lg font-bold text-light-on-surface">
            ApotekSync AI
          </span>
        </div>
        <h1 className="mt-5 font-display text-headline-md font-semibold text-light-on-surface">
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
