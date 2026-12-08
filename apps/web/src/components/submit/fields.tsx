"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FieldLabel, INPUT_CLASS } from "@/components/admin/parts";

// Input bersama untuk form pengajuan publik. Gaya mengikuti form admin supaya satu bahasa visual.

interface BaseProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: ReactNode;
  id: string;
}

export function Field({
  label,
  value,
  onChange,
  error,
  required,
  hint,
  id,
  type = "text",
  placeholder,
  inputMode,
  maxLength,
}: BaseProps & {
  type?: string;
  placeholder?: string;
  inputMode?: "numeric" | "text" | "tel" | "email";
  maxLength?: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_CLASS, "h-12")}
      />
      <Note id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextArea({ label, value, onChange, error, required, hint, id, placeholder, rows = 5 }: BaseProps & {
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <textarea
        id={id}
        value={value}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_CLASS, "min-h-[120px] resize-y")}
      />
      <Note id={id} error={error} hint={hint} />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  error,
  required,
  hint,
  id,
  placeholder,
  options,
}: BaseProps & { placeholder?: string; options: [string, string][] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <select
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_CLASS, "h-12 appearance-auto")}
      >
        <option value="">{placeholder ?? "Pilih"}</option>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      <Note id={id} error={error} hint={hint} />
    </div>
  );
}

function Note({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (!error && !hint) return null;
  return (
    <p id={`${id}-note`} className={cn("text-xs leading-4", error ? "font-medium text-[#b42318]" : "text-[#5c4b50]")}>
      {error ?? hint}
    </p>
  );
}

/** Kartu bagian form. */
export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-[#eadfe2] bg-white p-5 md:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl leading-8 font-bold text-[#1c1316]">{title}</h2>
        {description && <p className="text-sm leading-5 text-[#5c4b50]">{description}</p>}
      </div>
      {children}
    </section>
  );
}
