import { Button } from "../atoms/Button";

export type PaginationProps = {
  page: number;
  limit: number;
  total: number;
  noun: string;
  disabled?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
};

export function Pagination({
  page,
  limit,
  total,
  noun,
  disabled = false,
  onPrevious,
  onNext,
  className = "",
}: PaginationProps) {
  return (
    <div
      className={[
        "flex flex-wrap items-center justify-between gap-3 text-xs text-light-on-surface-variant",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span>
        Halaman {page} · {total} {noun}
      </span>
      <div className="flex gap-2">
        <Button disabled={disabled || page <= 1} onClick={onPrevious} variant="secondary">
          Sebelumnya
        </Button>
        <Button disabled={disabled || page * limit >= total} onClick={onNext} variant="secondary">
          Berikutnya
        </Button>
      </div>
    </div>
  );
}
