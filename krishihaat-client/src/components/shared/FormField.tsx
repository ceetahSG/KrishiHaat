import * as React from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FieldAriaOptions {
  hint?: React.ReactNode;
  error?: string | null;
}

/**
 * Returns the matching `aria-describedby` / `aria-invalid` attributes for an
 * input rendered inside `<FormField id={id} hint={…} error={…}>`.
 */
export function getFieldAria(
  id: string,
  { hint, error }: FieldAriaOptions = {},
): { "aria-describedby"?: string; "aria-invalid"?: true } {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(
    Boolean,
  );
  return {
    ...(ids.length > 0 ? { "aria-describedby": ids.join(" ") } : {}),
    ...(error ? { "aria-invalid": true as const } : {}),
  };
}

export interface FormFieldProps {
  /** Id of the control this label describes; also prefixes hint/error ids. */
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Persistent label + optional hint + inline error wrapper (`.field`).
 * Controls keep their own id and spread `getFieldAria(id, { hint, error })`.
 */
export function FormField({
  id,
  label,
  hint,
  error,
  optional = false,
  className,
  children,
}: FormFieldProps) {
  const hasError = Boolean(error);

  return (
    <div
      data-slot="form-field"
      className={cn("field", hasError && "field--error", className)}
    >
      <label className="field__label" htmlFor={id}>
        {label}
        {optional ? <span className="field__optional">Optional</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field__error" role="alert">
          <CircleAlert className="icon" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
