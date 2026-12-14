import { Icon, type IconName } from "../atoms/Icon";

export type StatCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon: IconName;
  iconClass?: string;
};

export function StatCard({ label, value, detail, icon, iconClass = "" }: StatCardProps) {
  return (
    <article className="metric-card rounded-xl border border-light-outline-variant/60 bg-light-surface-container-lowest p-5 shadow-[0_8px_24px_rgba(0,73,65,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-label-lg text-light-on-surface-variant">{label}</p>
        <span
          className={[
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            iconClass || "bg-light-secondary-container text-light-primary",
          ].join(" ")}
        >
          <Icon className="size-5" name={icon} />
        </span>
      </div>
      <p className="mt-2 font-display text-headline-lg text-light-on-surface">{value}</p>
      {detail ? <p className="mt-2 text-xs text-light-on-surface-variant">{detail}</p> : null}
    </article>
  );
}
