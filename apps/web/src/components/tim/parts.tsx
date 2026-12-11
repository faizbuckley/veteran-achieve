"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Code, Flag, Lightbulb, MapPin, Trophy, X } from "lucide-react";
import { STATUS_LABEL, type LobbyDetail, type LobbyStatus } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

export const fieldClass =
  "h-12 w-full rounded-lg border border-brand-100 bg-card px-4 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20";

const ICONS = [
  { Icon: Lightbulb, tone: "bg-brand-50" },
  { Icon: Flag, tone: "bg-stone-50" },
  { Icon: Code, tone: "bg-amber-50" },
  { Icon: MapPin, tone: "bg-brand-50" },
  { Icon: Trophy, tone: "bg-amber-50" },
];

export function TeamIcon({ id }: { id: string }) {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const { Icon, tone } = ICONS[hash % ICONS.length];
  return (
    <span className={cn("flex size-19 shrink-0 items-center justify-center rounded-xl", tone)}>
      <Icon aria-hidden="true" strokeWidth={1.8} className="size-7 text-primary" />
    </span>
  );
}

export function SlotMeter({
  status,
  filled,
  slots,
}: {
  status: LobbyStatus;
  filled: number;
  slots: number;
}) {
  return (
    <div className="flex w-full flex-col gap-2 sm:w-[250px]">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-brand-50 px-2 py-1 text-xs text-brand-700">
          {STATUS_LABEL[status]}
        </span>
        <span className="text-sm font-semibold text-brand-700">
          {filled} / {slots} slot terisi
        </span>
      </div>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: slots }, (_, slot) => (
          <span
            key={slot}
            className={cn("h-1 flex-1 rounded-full", slot < filled ? "bg-brand-700" : "bg-brand-100")}
          />
        ))}
      </div>
    </div>
  );
}

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-brand-100 bg-card p-6 text-foreground backdrop:bg-slate-900/45"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-brand-50 hover:text-primary"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </dialog>
  );
}

const historyTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

// Riwayat lobby (FR-93, FR-94): perubahan data lobby dan anggota yang dikeluarkan, terbaru dulu.
export function LobbyHistory({ history }: { history: LobbyDetail["history"] }) {
  if (!history || history.length === 0) return null;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-card p-5">
      <h2 className="text-xl font-semibold">Riwayat lobby</h2>
      <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
        {history.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-0.5">
            <span className="text-xs">{historyTime.format(new Date(entry.createdAt))} WIB</span>
            <span>{entry.message}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
