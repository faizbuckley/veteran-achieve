"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { showToast } from "@/components/profile/Toast";
import { BUTTON, CARD } from "@/components/membership/parts";
import { reloadMentor, useMentorDashboard } from "@/hooks/useMentorDashboard";
import { setAvailability, type OwnMentor } from "@/lib/mentor-dashboard";
import { cn } from "@/lib/utils";

export { BUTTON, CARD };

/** Tombol kecil, versi isi dan bergaris. */
const SM = "inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-semibold outline-none transition duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none";
export const BUTTON_SM = {
  primary: `${SM} bg-[#9b1b3d] text-white hover:bg-[#7a1530]`,
  secondary: `${SM} border-[1.5px] border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3]`,
  ghost: `${SM} text-[#9b1b3d] hover:bg-[#fdf0f3]`,
};

export const H4 = "font-display text-xl leading-7 font-medium text-[#1c1316]";

export function Badge({ tone = "brand", children }: { tone?: "brand" | "warn" | "neutral"; children: ReactNode }) {
  const style = {
    brand: "bg-[#fbdde4] text-[#7a1530]",
    warn: "bg-[#fff6db] text-[#6b4b00]",
    neutral: "bg-[#fbf7f7] text-[#5c4b50]",
  }[tone];
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap", style)}>
      {children}
    </span>
  );
}

/** Judul halaman mentor. */
export function MentorHeading({ title, description, aside }: { title: string; description: string; aside?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">{title}</h1>
        <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>
      </div>
      {aside && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{aside}</div>}
    </header>
  );
}

export function MentorGate({ children }: { children: (data: OwnMentor) => ReactNode }) {
  const { status, data, error, authLoading, isMentor } = useMentorDashboard();

  if (authLoading || (isMentor && (status === "idle" || status === "loading"))) {
    return (
      <section role="status" className={cn(CARD, "flex flex-col gap-2 p-5")}>
        <h2 className={H4}>Memuat</h2>
        <p className="text-sm leading-5 text-[#5c4b50]">Mohon tunggu sebentar.</p>
        <div aria-hidden="true" className="flex animate-pulse flex-col gap-2.5 rounded-2xl border border-[#eadfe2] p-4 motion-reduce:animate-none">
          <div className="h-3 w-24 rounded-full bg-[#f5eef0]" />
          <div className="h-3 w-44 rounded-full bg-[#f5eef0]" />
          <div className="h-3 w-36 rounded-full bg-[#f5eef0]" />
        </div>
      </section>
    );
  }

  if (!isMentor) {
    return (
      <section className={cn(CARD, "flex flex-col items-start gap-3 p-5")}>
        <h1 className={H4}>Halaman ini khusus mentor</h1>
        <p className="text-sm leading-5 text-[#5c4b50]">
          Dashboard dan ketersediaan hanya tampil untuk akun yang sudah disetujui sebagai mentor.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/beranda" className={BUTTON.secondary}>
            Kembali ke Beranda
          </Link>
          <Link href="/apply-mentor" className={BUTTON.primary}>
            Daftar jadi mentor
          </Link>
        </div>
      </section>
    );
  }

  if (status === "error" || !data) {
    return (
      <section role="alert" className={cn(CARD, "flex flex-col items-start gap-3 p-5")}>
        <h1 className={H4}>Dashboard mentor belum bisa dimuat</h1>
        <p className="text-sm leading-5 text-[#5c4b50]">{error ?? "Periksa koneksi, lalu coba lagi."}</p>
        <button type="button" onClick={() => void reloadMentor(false)} className={BUTTON.primary}>
          Coba lagi
        </button>
      </section>
    );
  }

  return <>{children(data)}</>;
}

export function AcceptanceToggle({ paused }: { paused: boolean }) {
  const [saving, setSaving] = useState(false);
  const active = !paused;

  async function toggle() {
    setSaving(true);
    try {
      await setAvailability({ paused: active });
      await reloadMentor();
      showToast(active ? "Penerimaan permintaan baru dijeda." : "Penerimaan permintaan baru aktif lagi.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Status penerimaan belum bisa diubah.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={() => void toggle()}
      disabled={saving}
      className={cn(
        "relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-linear-to-r px-4 py-3 text-left outline-none transition focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:opacity-80",
        active ? "from-[#e62f5f] to-[#f28a6b]" : "from-[#1c1316] to-[#3b2a2f]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          active ? "bg-[#ffc857]" : "bg-white/25",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] duration-200",
            active ? "left-[22px]" : "left-0.5",
          )}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm leading-5 font-semibold text-white">
          Terima permintaan baru: {saving ? "Menyimpan…" : active ? "Aktif" : "Jeda"}
        </span>
        <span className="text-xs leading-4 font-medium text-white/80">
          {active
            ? "Tim bisa mengirim permintaan di slot yang kamu buka."
            : "Tim tidak bisa mengirim permintaan baru. Sesi terkonfirmasi tetap berjalan."}
        </span>
      </span>
    </button>
  );
}

/** Kartu ringkasan mentor. */
export function StatCard({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className={cn(CARD, "flex min-w-0 flex-col gap-2 p-4")}>
      <p className="text-base leading-6 font-semibold text-[#1c1316]">{title}</p>
      <p className="font-display text-xl leading-7 font-medium text-[#1c1316]">{value}</p>
      <p className="text-sm leading-5 text-[#5c4b50]">{hint}</p>
    </div>
  );
}

export function MentorDialog({
  title,
  description,
  onClose,
  children,
  actions,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children?: ReactNode;
  actions: ReactNode;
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
      className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-[20px] border border-[#eadfe2] bg-white p-6 text-[#1c1316] backdrop:bg-[#1c1217]/38"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className={H4}>{title}</h2>
          {description && <p className="text-sm leading-5 text-[#7d6a70]">{description}</p>}
        </div>
        {children}
        <div className="flex flex-wrap items-center justify-end gap-3">{actions}</div>
      </div>
    </dialog>
  );
}

/** "Diubah 10 Des 2026, 21.14". */
const formatEdited = (at: string) =>
  `Diubah ${new Date(at)
    .toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
    .replace(":", ".")}`;

/** Catatan pembeli (Figma: Catatan pembeli · Rina). Judul memakai nama depan pembeli. */
export function BuyerNote({ author, note, updatedAt }: { author?: string; note: string | null; updatedAt: string | null }) {
  const title = author ? `Catatan dari ${author}` : "Catatan pembeli";
  return (
    <section aria-label={title} className="flex flex-col gap-2.5 rounded-lg border border-[#eadfe2] bg-[#fbf7f7] px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-base leading-6 font-semibold text-[#1c1316]">{title}</p>
        <p className="text-xs leading-4 font-medium text-[#7d6a70]">{updatedAt ? formatEdited(updatedAt) : "Belum ada pembaruan"}</p>
      </div>
      <div aria-hidden="true" className="h-px w-full bg-[#eadfe2]" />
      <p className="text-base leading-6 whitespace-pre-line text-[#1c1316]">{note?.trim() || "Belum ada catatan."}</p>
    </section>
  );
}

/** Keadaan kosong dengan maskot. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className={cn(CARD, "flex flex-col items-center gap-3 px-5 py-8 text-center")}>
      <img alt="" src="/img/mentor/eve-berpikir.png" width={96} height={96} className="size-24 object-contain" />
      <p className="text-sm leading-5 font-semibold text-[#1c1316]">{title}</p>
      <p className="max-w-md text-sm leading-5 text-[#5c4b50]">{body}</p>
      {action}
    </div>
  );
}
