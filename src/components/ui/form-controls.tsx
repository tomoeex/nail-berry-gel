"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/server/actions/types";

/**
 * ชุดคอนโทรลฟอร์ม
 * - ผูกข้อความ error กับช่องกรอกด้วย aria-describedby และตั้ง aria-invalid
 * - ป้ายกำกับเป็นภาษาไทยตัวปกติ ไม่ใช้ตัวพิมพ์ใหญ่ เพราะอ่านยาก
 */

interface FieldShellProps {
  label: string;
  name: string;
  hint?: string;
  error?: string[];
  required?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export function Field({
  label,
  name,
  hint,
  error,
  required,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={cn("mb-5", className)}>
      <label className="nb-label" htmlFor={name}>
        {label}
        {required ? (
          <span className="text-nb-red" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={`${name}-hint`} className="nb-hint">
          {hint}
        </p>
      ) : null}
      {error?.length ? (
        <p id={`${name}-error`} className="nb-error" role="alert">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(name: string, hint?: string, error?: string[]) {
  return (
    [hint ? `${name}-hint` : null, error?.length ? `${name}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  hint?: string;
  error?: string[];
  fieldClassName?: string;
}

export function TextField({
  label,
  name,
  hint,
  error,
  className,
  fieldClassName,
  ...rest
}: TextFieldProps) {
  return (
    <Field
      label={label}
      name={name}
      hint={hint}
      error={error}
      required={rest.required}
      className={fieldClassName}
    >
      <input
        id={name}
        name={name}
        className={cn("nb-input", className)}
        aria-invalid={error?.length ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        {...rest}
      />
    </Field>
  );
}

interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  name: string;
  hint?: string;
  error?: string[];
}

export function TextAreaField({
  label,
  name,
  hint,
  error,
  className,
  ...rest
}: TextAreaFieldProps) {
  return (
    <Field label={label} name={name} hint={hint} error={error} required={rest.required}>
      <textarea
        id={name}
        name={name}
        className={cn("nb-input min-h-24 resize-y", className)}
        aria-invalid={error?.length ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        {...rest}
      />
    </Field>
  );
}

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  hint?: string;
  error?: string[];
  children: React.ReactNode;
}

export function SelectField({
  label,
  name,
  hint,
  error,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  return (
    <Field label={label} name={name} hint={hint} error={error} required={rest.required}>
      <select
        id={name}
        name={name}
        className={cn("nb-input", className)}
        aria-invalid={error?.length ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        {...rest}
      >
        {children}
      </select>
    </Field>
  );
}

export function SubmitButton({
  children,
  className,
  pendingLabel = "กำลังบันทึก...",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={cn("nb-btn nb-btn-red w-full", className)}
      disabled={pending || rest.disabled}
      {...rest}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** ข้อความผลลัพธ์ที่แสดงค้างไว้ในฟอร์ม (คู่กับ toast ที่เด้งมุมจอ) */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.error && !state.message) return null;
  const isError = Boolean(state.error);

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        "mb-5 flex items-start gap-2 border-l-4 px-3 py-2 text-sm font-medium",
        isError
          ? "border-nb-red bg-nb-red-soft text-nb-red-dark"
          : "border-nb-blue bg-nb-blue-soft text-nb-blue-dark",
      )}
    >
      <span aria-hidden="true" className="font-semibold">
        {isError ? "✕" : "✓"}
      </span>
      <span>{state.error ?? state.message}</span>
    </p>
  );
}
