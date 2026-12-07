/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { initials, TIER_LABEL, type MentorTier } from "@/lib/mentors";
import { cn } from "@/lib/utils";

export { BUTTON, CARD } from "@/components/membership/parts";

/** Bayangan Figma "Shadow/Soft" dan "Shadow/Float". */
export const SHADOW_SOFT =
  "shadow-[0_28px_56px_-12px_rgba(176,18,63,0.1),0_10px_24px_-4px_rgba(176,18,63,0.08),0_1px_2px_0_rgba(42,10,20,0.05)]";
export const SHADOW_FLOAT =
  "shadow-[0_40px_80px_-16px_rgba(176,18,63,0.14),0_16px_32px_-6px_rgba(176,18,63,0.1),0_2px_4px_0_rgba(42,10,20,0.06)]";

/** Tombol kecil (Figma: Button Secondary SM). */
export const BUTTON_SM =
  "inline-flex min-h-10 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-4 text-sm font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none";

const TIER_STYLE: Record<MentorTier, string> = {
  BUDDY: "bg-[#fdf0f3] text-[#7a1530]",
  ACE: "bg-[#fbdde4] text-[#7a1530]",
  VETERAN: "bg-[#ffc857] text-[#1c1316]",
};

export function TierBadge({ tier }: { tier: MentorTier }) {
  return <Pill className={TIER_STYLE[tier]}>{TIER_LABEL[tier]}</Pill>;
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap",
        className ?? "bg-[#fbf7f7] text-[#5c4b50]",
      )}
    >
      {children}
    </span>
  );
}

export function MentorAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const box = { sm: "size-12 rounded-3xl", md: "size-13 rounded-3xl", lg: "size-22 rounded-3xl" }[size];
  const text = size === "lg" ? "text-[40px] leading-12 font-bold tracking-[-0.4px]" : "text-xl leading-7 font-medium";
  if (avatarUrl) {
    return <img alt="" src={avatarUrl} className={cn(box, "shrink-0 object-cover")} />;
  }
  return (
    <span aria-hidden="true" className={cn(box, "flex shrink-0 items-center justify-center bg-[#fbdde4]")}>
      <span className={cn("font-display text-[#7a1530]", text)}>{initials(name)}</span>
    </span>
  );
}

/** Jejak halaman: item terakhir adalah halaman ini. */
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Jejak halaman" className="text-sm leading-5">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {index > 0 && (
              <span aria-hidden="true" className="text-[#7d6a70]">
                /
              </span>
            )}
            {item.href ? (
              <Link
                href={item.href}
                className="rounded font-semibold text-[#9b1b3d] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-[#5c4b50]">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Kartu bagian (Figma: Tentang, Portofolio, dsb.). */
export function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-2xl border border-[#eadfe2] bg-white p-6", className)}>
      <h2 className="text-xl leading-7 font-medium text-[#1c1316]">{title}</h2>
      {children}
    </section>
  );
}

/** Teks pengganti saat data belum dikirim backend. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-5 font-normal text-[#7d6a70]">{children}</p>;
}

/** Banner berbingkai kiri (Figma: "Mentor sedang jeda", "Kecocokan dengan lomba"). */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#eadfe2] bg-white py-3 pr-4 pl-5">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#ebc55c]" />
      <p className="text-sm leading-5 font-semibold text-[#1c1316]">{title}</p>
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">{children}</p>
    </div>
  );
}

/** Baris label kiri, nilai kanan. */
export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm leading-5">
      <dt className="flex-1 font-normal text-[#5c4b50]">{label}</dt>
      <dd className="text-right font-semibold text-[#1c1316]">{value}</dd>
    </div>
  );
}
