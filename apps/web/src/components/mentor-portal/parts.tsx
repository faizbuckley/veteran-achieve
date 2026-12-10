"use client";

import type { ReactNode } from "react";
import { Toaster } from "@/components/profile/Toast";
import { MentorGate, BUTTON, CARD, H4 } from "@/components/mentor-dashboard/parts";
import type { OwnMentor } from "@/lib/mentor-dashboard";
import { cn } from "@/lib/utils";

export { BUTTON, CARD, H4 };

/** Kerangka halaman mentor: hanya akun mentor yang melihat isinya. */
export function PortalPage({ children }: { children: (mentor: OwnMentor) => ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
      <Toaster />
      <MentorGate>{children}</MentorGate>
    </div>
  );
}

interface QueryLike<T> {
  state: { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };
  retry: () => void;
}

/** Memuat, gagal, atau siap. Tampilan siap diberikan oleh pemanggil. */
export function QueryBoundary<T>({ query, children }: { query: QueryLike<T>; children: (data: T) => ReactNode }) {
  const { state, retry } = query;
  if (state.status === "loading") {
    return (
      <section role="status" aria-live="polite" className={cn(CARD, "flex flex-col gap-3 p-5")}>
        <p className="text-sm leading-5 font-semibold text-[#1c1316]">Memuat data</p>
        <div aria-hidden="true" className="flex animate-pulse flex-col gap-2.5 motion-reduce:animate-none">
          <div className="h-3 w-1/3 rounded-full bg-[#f5eef0]" />
          <div className="h-3 w-2/3 rounded-full bg-[#f5eef0]" />
          <div className="h-3 w-1/2 rounded-full bg-[#f5eef0]" />
        </div>
      </section>
    );
  }
  if (state.status === "error") {
    return (
      <section role="alert" className={cn(CARD, "flex flex-col items-start gap-3 p-5")}>
        <h2 className={H4}>Data belum bisa dimuat</h2>
        <p className="text-sm leading-5 text-[#5c4b50]">{state.message}</p>
        <button type="button" onClick={retry} className={BUTTON.primary}>
          Coba lagi
        </button>
      </section>
    );
  }
  return <>{children(state.data)}</>;
}

export function FilterChips<K extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: K;
  options: { key: K; label: string }[];
  onChange: (key: K) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.key)}
            className={cn(
              "h-10 min-h-10 rounded-full border px-3 text-sm leading-5 font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40",
              selected
                ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]"
                : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#9b1b3d]/50",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface Column {
  label: string;
  /** Kelas lebar kolom. Tanpa ini kolom mengisi sisa ruang. */
  width?: string;
}

const cell = (column: Column) => cn("flex min-w-0 items-center", column.width ?? "flex-1", column.width && "shrink-0");

/** Tabel kartu: kepala abu lembut, baris dipisah garis. Bisa digulir ke samping di layar sempit. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  cells,
  minWidth = 860,
  rowClass,
}: {
  caption: string;
  columns: Column[];
  rows: T[];
  rowKey: (row: T) => string;
  cells: (row: T) => ReactNode[];
  minWidth?: number;
  rowClass?: (row: T) => string | undefined;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#eadfe2] bg-white">
      <div role="table" aria-label={caption} style={{ minWidth }}>
        <div role="row" className="flex items-center gap-4 bg-[#fbf7f7] px-5 py-3">
          {columns.map((column) => (
            <div key={column.label} role="columnheader" className={cell(column)}>
              <p className="text-sm leading-5 font-semibold text-[#5c4b50]">{column.label}</p>
            </div>
          ))}
        </div>
        {rows.map((row) => (
          <div
            key={rowKey(row)}
            role="row"
            className={cn("flex items-center gap-4 border-t border-[#eadfe2] px-5 py-3", rowClass?.(row))}
          >
            {cells(row).map((content, index) => (
              <div key={columns[index]!.label} role="cell" className={cell(columns[index]!)}>
                {content}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export const CELL_STRONG = "text-sm leading-5 font-semibold text-[#1c1316]";
export const CELL = "min-w-0 text-sm leading-5 text-[#1c1316]";

/** Catatan pembeli, gaya sticky note krem. */
export function StickyNote({ author, note, updatedAt }: { author: string; note: string | null; updatedAt: string | null }) {
  const edited = updatedAt
    ? `Diubah ${new Date(updatedAt).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      }).replace(":", ".")}`
    : "Belum ada pembaruan";
  return (
    <section aria-label={`Catatan dari ${author}`} className="flex flex-col gap-2.5 rounded-lg border border-[#ebc55c] bg-[#fdf4ec] px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-base leading-6 font-semibold text-[#1c1316]">Catatan dari {author}</p>
        <p className="text-xs leading-4 font-medium text-[#7d6a70]">{edited}</p>
      </div>
      <p className="text-base leading-6 whitespace-pre-line text-[#1c1316]">{note?.trim() || "Belum ada catatan."}</p>
    </section>
  );
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-4 font-medium text-[#7d6a70]">{children}</p>;
}

export function ErrorText({ children }: { children: string | null | undefined }) {
  return children ? (
    <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
      {children}
    </p>
  ) : null;
}
