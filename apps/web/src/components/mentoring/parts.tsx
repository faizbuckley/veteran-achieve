import type { ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const CARD_BOX = "rounded-2xl border border-[#eadfe2] bg-white";
export const H4 = "text-xl leading-7 font-medium text-[#1c1316]";
export const LABEL = "text-sm leading-5 font-semibold text-[#5c4b50]";
export const CAPTION = "text-xs leading-4 font-medium text-[#7d6a70]";

export type BadgeTone = "neutral" | "warn" | "cream" | "brand";

const BADGE: Record<BadgeTone, string> = {
  neutral: "bg-[#fbf7f7] text-[#7d6a70]",
  warn: "bg-[#fff6db] text-[#6b4b00]",
  cream: "bg-[#fdf4ec] text-[#7a1530]",
  brand: "bg-[#fbdde4] text-[#7a1530]",
};

/** Figma: Badge di kepala Kartu Sesi. */
export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap", BADGE[tone])}>
      {children}
    </span>
  );
}

/** Figma: Alert dengan aksen kiri 4px. */
export function Alert({
  icon: Icon,
  accent,
  title,
  children,
}: {
  icon: LucideIcon;
  accent: "warn" | "brand" | "muted";
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative flex w-full gap-3 overflow-hidden rounded-2xl border border-[#eadfe2] bg-white px-4 py-3">
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          accent === "warn" ? "bg-[#ebc55c]" : accent === "brand" ? "bg-[#9b1b3d]" : "bg-[#7d6a70]",
        )}
      />
      <Icon
        aria-hidden="true"
        className={cn("size-5 shrink-0", accent === "warn" ? "text-[#6b4b00]" : "text-[#9b1b3d]")}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5 text-[#1c1316]">
        <p className="font-semibold">{title}</p>
        {children && <div className="font-normal break-words">{children}</div>}
      </div>
    </div>
  );
}

/** Figma: Chip pilihan tanggal/slot. Terpilih = merah dengan ikon centang. */
export function ChoiceChip({
  selected,
  onClick,
  children,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm leading-5 font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40",
        selected
          ? "border-[#9b1b3d] bg-[#9b1b3d] text-white"
          : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#f5b8c6]",
      )}
    >
      {selected && <Check aria-hidden="true" className="size-4" />}
      {children}
    </button>
  );
}
