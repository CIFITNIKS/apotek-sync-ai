import type { ReactNode } from "react";

export type FormFieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  htmlFor?: string;
  children: ReactNode;
};

export function FormField({ label, hint, className = "", htmlFor, children }: FormFieldProps) {
  return (
    <label className={["field-label", className].filter(Boolean).join(" ")} htmlFor={htmlFor}>
      {label}
      {children}
      {hint ? (
        <span className="block text-xs font-normal text-light-on-surface-variant">{hint}</span>
      ) : null}
    </label>
  );
}
