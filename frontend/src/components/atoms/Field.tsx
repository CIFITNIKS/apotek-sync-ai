import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};

export function TextField({ label, className = "", id, ...rest }: TextFieldProps) {
  const field = (
    <input {...rest} className={["field", className].filter(Boolean).join(" ")} id={id} />
  );

  if (!label) {
    return field;
  }

  return (
    <label className="field-label" htmlFor={id}>
      {label}
      {field}
    </label>
  );
}

export type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
};

export function SelectField({ label, className = "", id, children, ...rest }: SelectFieldProps) {
  const field = (
    <select {...rest} className={["field", className].filter(Boolean).join(" ")} id={id}>
      {children}
    </select>
  );

  if (!label) {
    return field;
  }

  return (
    <label className="field-label" htmlFor={id}>
      {label}
      {field}
    </label>
  );
}
