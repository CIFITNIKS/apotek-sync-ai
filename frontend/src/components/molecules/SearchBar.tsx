import type { FormEvent } from "react";
import { Button } from "../atoms/Button";
import { TextField } from "../atoms/Field";

export type SearchBarProps = {
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
  onSearch: () => void;
  placeholder?: string;
  disabled?: boolean;
  buttonLabel?: string;
  className?: string;
};

export function SearchBar({
  label = "Cari",
  value,
  onValueChange,
  onSearch,
  placeholder,
  disabled = false,
  buttonLabel = "Cari",
  className = "",
}: SearchBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form
      className={["flex flex-wrap items-end gap-2", className].filter(Boolean).join(" ")}
      onSubmit={handleSubmit}
    >
      <TextField
        aria-label={label}
        className="min-w-48 flex-1"
        label={label}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      <Button disabled={disabled} type="submit" variant="secondary">
        {buttonLabel}
      </Button>
    </form>
  );
}
