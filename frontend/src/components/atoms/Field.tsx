import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
};

export function TextField({ label, hint, error, className = "", id, ...rest }: TextFieldProps) {
  const field = (
    <input
      {...rest}
      aria-invalid={error ? true : undefined}
      className={["field", error ? "field-error" : "", className].filter(Boolean).join(" ")}
      id={id}
    />
  );

  if (!label && !hint && !error) {
    return field;
  }

  return (
    <label className="field-label" htmlFor={id}>
      {label ? <span>{label}</span> : null}
      {field}
      {error ? <span className="field-message field-message-error">{error}</span> : hint ? <span className="field-message">{hint}</span> : null}
    </label>
  );
}

export type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
};

export function SelectField({ label, hint, error, className = "", id, children, ...rest }: SelectFieldProps) {
  const field = (
    <select
      {...rest}
      aria-invalid={error ? true : undefined}
      className={["field", error ? "field-error" : "", className].filter(Boolean).join(" ")}
      id={id}
    >
      {children}
    </select>
  );

  if (!label && !hint && !error) {
    return field;
  }

  return (
    <label className="field-label" htmlFor={id}>
      {label ? <span>{label}</span> : null}
      {field}
      {error ? <span className="field-message field-message-error">{error}</span> : hint ? <span className="field-message">{hint}</span> : null}
    </label>
  );
}
