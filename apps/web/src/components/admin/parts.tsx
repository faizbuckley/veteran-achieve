"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

// Bagian bersama Panel Admin. Token mengikuti Figma "17. Panel Admin":
// ink #1c1316, ink-2 #5c4b50, line #eadfe2, bg-soft #fbf7f7, brand-50 #fdf0f3, brand-600 #9b1b3d, brand-700 #7a1530.

export const FOCUS_RING = "outline-none focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40";

/** Tombol pil utama (Figma: Button Primary). */
export const PRIMARY_BUTTON = cn(
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#9b1b3d] px-6 text-base font-semibold whitespace-nowrap text-white transition hover:bg-[#7a1530] disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
);

/** Tombol pil bergaris (Figma: Button Secondary). */
export const OUTLINE_BUTTON = cn(
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[#9b1b3d] bg-white px-6 text-base font-semibold whitespace-nowrap text-[#9b1b3d] transition hover:bg-[#fdf0f3] disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
);

/** Tombol teks (Figma: Button Ghost). */
export const GHOST_BUTTON = cn(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-3 py-2 text-base font-semibold whitespace-nowrap text-[#9b1b3d] transition hover:bg-[#fdf0f3] disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
);

/** Tombol kecil di baris tabel (Tolak / Verifikasi). */
export const SMALL_OUTLINE = cn(
  "inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-[#9b1b3d] bg-white px-4 text-sm font-semibold text-[#9b1b3d] transition hover:bg-[#fdf0f3] disabled:opacity-50",
  FOCUS_RING,
);
export const SMALL_PRIMARY = cn(
  "inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#9b1b3d] px-4 text-sm font-semibold text-white transition hover:bg-[#7a1530] disabled:opacity-50",
  FOCUS_RING,
);

export function PageHeader({
  title,
  description,
  action,
  badge,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <header className="flex w-full flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="font-display text-3xl leading-10 font-bold tracking-[-0.4px] text-[#1c1316] md:text-[40px] md:leading-12">
          {title}
        </h1>
        {description && <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>}
      </div>
      {badge}
      {action}
    </header>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Cari",
  label = "Cari",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <label className="flex h-12 min-w-60 flex-1 items-center gap-2.5 rounded-lg border border-[#eadfe2] bg-white px-4 focus-within:ring-3 focus-within:ring-[#9b1b3d]/30">
      <Search aria-hidden="true" className="size-5 shrink-0 text-[#9b1b3d]" strokeWidth={1.8} />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-sm font-normal text-[#1c1316] outline-none placeholder:text-[#5c4b50]"
      />
    </label>
  );
}

/** Nilai pencarian yang dikirim ke server setelah pengguna berhenti mengetik. */
export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function FilterChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex h-10 shrink-0 items-center rounded-full border px-3 text-sm leading-5 font-semibold transition",
        FOCUS_RING,
        selected
          ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]"
          : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#9b1b3d]/50",
      )}
    >
      {children}
    </button>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-wrap items-center gap-2">{children}</div>;
}

// ---------- Tabel ----------

export interface Column {
  label: string;
  /** Kelas lebar kolom, mis. "w-[190px]". Kosong = kolom fleksibel. */
  className?: string;
}

export function DataTable({
  columns,
  children,
  minWidth = "min-w-[880px]",
}: {
  columns: Column[];
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[#eadfe2] bg-white">
      <div role="table" className={cn("flex w-full flex-col", minWidth)}>
        <div role="row" className="flex items-center gap-4 bg-[#fbf7f7] px-5 py-3">
          {columns.map((col) => (
            <div
              key={col.label}
              role="columnheader"
              className={cn("text-sm leading-5 font-semibold text-[#5c4b50]", col.className ?? "min-w-0 flex-1")}
            >
              {col.label}
            </div>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="row" className={cn("flex min-h-[72px] items-center gap-4 border-t border-[#eadfe2] px-5 py-3", className)}>
      {children}
    </div>
  );
}

export function Cell({
  children,
  className,
  strong = false,
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
}) {
  return (
    <div
      role="cell"
      className={cn(
        "text-sm leading-5 text-[#1c1316]",
        strong ? "font-semibold" : "font-normal",
        className ?? "min-w-0 flex-1",
      )}
    >
      {children}
    </div>
  );
}

// ---------- Badge ----------

export type BadgeTone = "warn" | "brand" | "error" | "neutral" | "success";

const BADGE_TONE: Record<BadgeTone, string> = {
  warn: "bg-[#fff6db] text-[#6b4b00]",
  brand: "bg-[#fbdde4] text-[#7a1530]",
  error: "bg-[#fdecec] text-[#9b1c1c]",
  neutral: "bg-[#fbf7f7] text-[#5c4b50] ring-1 ring-[#eadfe2]",
  success: "bg-[#e7f6ec] text-[#1f6b3a]",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap", BADGE_TONE[tone])}>
      {children}
    </span>
  );
}

// ---------- Kartu & state ----------

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-2xl border border-[#eadfe2] bg-white p-5", className)}>
      {children}
    </section>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl leading-7 font-medium text-[#1c1316]">{children}</h2>;
}

export function LoadingState({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div role="status" className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#eadfe2] bg-white px-5 py-12 text-sm text-[#5c4b50]">
      <span className="size-4 animate-spin rounded-full border-2 border-[#9b1b3d] border-t-transparent" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex w-full flex-col items-start gap-3 rounded-2xl border border-[#f3c9c9] bg-white px-5 py-6">
      <p className="text-base font-semibold text-[#1c1316]">Data belum bisa dimuat</p>
      <p className="text-sm text-[#5c4b50]">{message ?? "Periksa koneksi lalu coba lagi."}</p>
      <button type="button" onClick={onRetry} className={OUTLINE_BUTTON}>
        Coba lagi
      </button>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-start gap-2 rounded-2xl border border-[#eadfe2] bg-white px-5 py-8">
      <p className="text-base font-semibold text-[#1c1316]">{title}</p>
      {description && <p className="text-sm text-[#5c4b50]">{description}</p>}
      {action}
    </div>
  );
}

/** Tautan teks merah di kolom Aksi. */
export function TextLink({ href, children, external = false }: { href: string; children: ReactNode; external?: boolean }) {
  const className = cn("rounded-full px-2 py-1 text-base font-semibold text-[#9b1b3d] hover:bg-[#fdf0f3]", FOCUS_RING);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function TextButton({
  onClick,
  children,
  disabled,
  className,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full px-2 py-1 text-base font-semibold whitespace-nowrap text-[#9b1b3d] transition hover:bg-[#fdf0f3] disabled:opacity-50",
        FOCUS_RING,
        className,
      )}
    >
      {children}
    </button>
  );
}

// ---------- Dialog ----------

export function Dialog({
  title,
  description,
  onClose,
  busy = false,
  children,
  width = "max-w-[560px]",
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
  width?: string;
}) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1316]/35 px-4 py-6 animate-in fade-in duration-150"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-full w-full flex-col gap-4 overflow-y-auto rounded-3xl border border-[#eadfe2] bg-white p-7 shadow-[0_20px_50px_rgba(74,13,31,0.16)]",
          width,
        )}
      >
        <div className="flex flex-col gap-3">
          <h2 id={titleId} className="font-display text-2xl leading-8 font-bold text-[#1c1316]">
            {title}
          </h2>
          {description && <div className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-3 pt-2">{children}</div>;
}

export function FieldLabel({ htmlFor, children, required = false }: { htmlFor?: string; children: ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="text-sm leading-5 font-semibold text-[#1c1316]">
      {children}
      {required && <span className="ml-1 text-[#e11d48]">*</span>}
    </label>
  );
}

export const INPUT_CLASS =
  "w-full rounded-xl border border-[#eadfe2] bg-white px-4 py-3 text-base font-normal text-[#1c1316] outline-none placeholder:text-[#5c4b50]/70 focus:border-[#9b1b3d] focus:ring-3 focus:ring-[#9b1b3d]/20 disabled:bg-[#fbf7f7] disabled:text-[#5c4b50] aria-invalid:border-[#b42318]";

/** Dialog dengan satu isian alasan wajib, dipakai untuk tolak dan nonaktifkan. */
export function ReasonDialog({
  title,
  description,
  label,
  confirmLabel,
  hint = "Minimal 3 karakter, maksimal 200.",
  onClose,
  onConfirm,
  minLength = 3,
  maxLength = 200,
}: {
  title: string;
  description: ReactNode;
  label: string;
  confirmLabel: string;
  hint?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  minLength?: number;
  maxLength?: number;
}) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trimmed.length < minLength) {
      setError(`Isi ${label.toLowerCase()} minimal ${minLength} karakter.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.");
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} description={description} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <FieldLabel htmlFor={id} required>
          {label}
        </FieldLabel>
        <textarea
          id={id}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={maxLength}
          rows={4}
          placeholder="Ceritakan singkat alasanmu..."
          aria-invalid={Boolean(error)}
          className={cn(INPUT_CLASS, "min-h-[120px] resize-y")}
        />
        <p className="text-xs leading-4 text-[#5c4b50]">
          {hint} {trimmed.length}/{maxLength}
        </p>
        {error && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {error}
          </p>
        )}
        <DialogActions>
          <button type="button" onClick={onClose} disabled={busy} className={GHOST_BUTTON}>
            Batal
          </button>
          <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

/** Pesan error singkat di atas tabel (mis. aksi gagal). */
export function InlineError({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex w-full items-start justify-between gap-3 rounded-xl border border-[#f3c9c9] bg-[#fdecec] px-4 py-3 text-sm font-medium text-[#9b1c1c]">
      <span>{message}</span>
      <button type="button" onClick={onDismiss} className="shrink-0 text-xs font-semibold underline">
        Tutup
      </button>
    </div>
  );
}
