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
    <article className="metric-card relative overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-light-surface-container-lowest p-5 shadow-[0_1px_2px_rgba(21,32,30,0.03),0_16px_34px_-18px_rgba(13,90,80,0.22)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-label-lg text-light-on-surface-variant">{label}</p>
        <span
          className={[
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-black/[0.03]",
            iconClass || "bg-light-secondary-container text-light-primary",
          ].join(" ")}
        >
          <Icon className="size-5" name={icon} />
        </span>
      </div>
      <p className="mt-2 font-display text-headline-lg tabular-nums text-light-on-surface">{value}</p>
      {detail ? <p className="mt-2 text-xs leading-5 text-light-on-surface-variant">{detail}</p> : null}
    </article>
  );
}
