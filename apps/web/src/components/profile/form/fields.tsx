"use client";

import { useId, type ReactNode, type SelectHTMLAttributes, type InputHTMLAttributes } from "react";
import { ChevronDown, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export const CONTROL =
  "h-12 w-full rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 text-base font-normal outline-none transition-colors focus:border-[#9B2226] focus:bg-white focus:ring-2 focus:ring-[#9B2226]/10 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:focus:border-destructive";

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-normal text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

export function FormSection({
  title,
  required,
  description,
  invalid,
  className,
  children,
}: {
  title: string;
  required?: boolean;
  description?: string;
  invalid?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      data-invalid={invalid || undefined}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]",
        invalid ? "border-destructive/50 bg-red-50" : "border-neutral-200/90 bg-white",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-medium">
          {title}
          {required && " *"}
        </h2>
        {description && <p className="text-sm font-normal text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Label pemisah kelompok section; menempel ke card di bawahnya. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <p className="-mb-3 px-1 text-xs font-semibold tracking-wider text-neutral-400 uppercase">{children}</p>;
}

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
}

function Field({
  id,
  label,
  required,
  error,
  helper,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1.5 text-brand-500">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <ErrorText id={`${id}-note`}>{error}</ErrorText>
      ) : (
        helper && (
          <p id={`${id}-note`} className="text-xs font-normal text-muted-foreground">
            {helper}
          </p>
        )
      )}
    </div>
  );
}

export function SelectField({
  label,
  required,
  error,
  helper,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Field id={id} label={label} required={required} error={error} helper={helper}>
      <div className="relative">
        <select
          {...props}
          id={id}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helper ? `${id}-note` : undefined}
          className={cn(CONTROL, "appearance-none truncate pr-11")}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2"
        />
      </div>
    </Field>
  );
}

export function TextField({
  label,
  required,
  error,
  helper,
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Field id={id} label={label} required={required} error={error} helper={helper}>
      <input
        {...props}
        id={id}
        aria-required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error || helper ? `${id}-note` : undefined}
        className={CONTROL}
      />
    </Field>
  );
}

export function Chip({
  selected,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={cn(
        "min-h-10 rounded-full border px-3 text-sm font-semibold break-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        selected
          ? "border-brand-600 bg-brand-50 text-brand-700"
          : "border-brand-100 bg-card text-muted-foreground enabled:hover:border-brand-300",
      )}
    >
      {children}
    </button>
  );
}
