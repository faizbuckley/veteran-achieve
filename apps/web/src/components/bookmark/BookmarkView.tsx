"use client";

import Link from "next/link";
import { Calendar, Check, MapPin, Trophy, Users, type LucideIcon } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FooterArt } from "@/components/membership/parts";
import { reloadBookmarks, useBookmarks } from "@/hooks/useBookmarks";
import type { BookmarkItem } from "@/lib/bookmarks";
import {
  LEVEL_LABEL,
  formatFee,
  formatPeriod,
  formatPlace,
  formatPrizeShort,
  formatTeam,
} from "@/lib/competition-format";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl border border-[#eadfe2] bg-white";
const BUTTON_PRIMARY =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#9b1b3d] px-6 text-base font-semibold text-white outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#7a1530] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";
const BUTTON_SECONDARY =
  "inline-flex min-h-12 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-6 text-base font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

export function BookmarkView() {
  const { status, items, quota, plan, isPending, toggle } = useBookmarks();
  const ready = status === "ready";

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">Bookmark</h1>
          <p aria-live="polite" className="text-sm leading-5 font-normal text-[#5c4b50]">
            {ready ? "Lihat kembali lomba yang sudah kamu simpan." : "Memuat bookmark…"}
          </p>
        </header>

        {ready && <QuotaBar used={quota.used} max={quota.max} planName={plan?.name ?? null} />}

        {status === "error" ? (
          <section role="alert" className={`${CARD} flex flex-col items-start gap-3 p-5`}>
            <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Bookmark belum bisa dimuat</h2>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">Periksa koneksi, lalu coba lagi.</p>
            <button type="button" onClick={reloadBookmarks} className={BUTTON_PRIMARY}>
              Coba lagi
            </button>
          </section>
        ) : !ready ? (
          // Figma: "Desktop · Bookmark / Memuat" (node 894:33613).
          <section role="status" className={`${CARD} flex flex-col gap-2 p-5`}>
            <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Memuat</h2>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">Mohon tunggu sebentar.</p>
            <div aria-hidden="true" className="flex animate-pulse flex-col gap-2.5 rounded-2xl border border-[#eadfe2] p-4 motion-reduce:animate-none">
              <div className="h-3 w-24 rounded-full bg-[#f5eef0]" />
              <div className="h-3 w-44 rounded-full bg-[#f5eef0]" />
              <div className="h-3 w-36 rounded-full bg-[#f5eef0]" />
              <div className="mt-1.5 h-6 w-18 rounded-full bg-[#f5eef0]" />
            </div>
          </section>
        ) : items.length === 0 ? (
          <section className={`${CARD} flex flex-col items-start gap-3 p-5`}>
            <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Belum ada bookmark</h2>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">
              Simpan lomba dari Daftar Lomba supaya mudah ditemukan lagi.
            </p>
            <Link href="/lomba" className={BUTTON_SECONDARY}>
              Jelajahi lomba
            </Link>
          </section>
        ) : (
          <ul aria-label="Lomba tersimpan" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id} className="flex">
                <BookmarkCard item={item} pending={isPending(item.id)} onRemove={() => void toggle(item.id)} />
              </li>
            ))}
          </ul>
        )}

        <FooterArt />
      </div>
    </div>
  );
}

/** Kuota bookmark dari paket akun di server. */
function QuotaBar({ used, max, planName }: { used: number; max: number | null; planName: string | null }) {
  const account = planName ? `Akun ${planName}` : "Akunmu";
  if (max === null) {
    return (
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">
        {used} lomba tersimpan · {account} bisa menyimpan tanpa batas.
      </p>
    );
  }
  const full = used >= max;
  return (
    <div className={`${CARD} flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between`}>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-sm leading-5 font-semibold text-[#1c1316]">
          {used} dari {max} bookmark terpakai
          <span className="font-normal text-[#5c4b50]"> · {account}</span>
        </p>
        <div
          role="progressbar"
          aria-label="Kuota bookmark"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={Math.min(used, max)}
          className="h-1.5 w-full max-w-80 overflow-hidden rounded-full bg-[#f5eef0]"
        >
          <div
            className={cn("h-full rounded-full", full ? "bg-[#9b1b3d]" : "bg-[#f43f5e]")}
            style={{ width: `${Math.min(100, (used / Math.max(max, 1)) * 100)}%` }}
          />
        </div>
      </div>
      {full && (
        <p className="text-xs leading-4 font-medium text-[#5c4b50] sm:text-right">
          Bookmark penuh.{" "}
          <Link href="/membership" className="rounded font-semibold text-[#9b1b3d] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40">
            Lihat paket Contender
          </Link>
        </p>
      )}
    </div>
  );
}

/** Figma: "Kartu / Bookmark" (node 386:4703). */
function BookmarkCard({ item, pending, onRemove }: { item: BookmarkItem; pending: boolean; onRemove: () => void }) {
  const prize = [formatFee(item.fee), item.prizePool ? formatPrizeShort(item.prizePool) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className={`${CARD} flex w-full flex-col gap-1 pb-4`}>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {item.category && (
            <span className="rounded-full bg-[#fdf0f3] px-2 py-1 text-xs leading-4 font-normal text-[#7a1530]">
              {item.category.name}
            </span>
          )}
          <span className="text-xs leading-4 font-normal text-[#5c4b50]">{LEVEL_LABEL[item.tingkat]}</span>
          {item.expired && (
            <span className="rounded-full bg-[#f5eef0] px-2 py-1 text-xs leading-4 font-medium text-[#5c4b50]">
              Sudah lewat
            </span>
          )}
        </div>
        <h2 className="text-xl leading-7 font-bold text-[#1c1316]">{item.title}</h2>
        <p className="text-sm leading-5 font-normal text-[#5c4b50]">{item.organizer}</p>
        <div aria-hidden="true" className="h-px bg-[#eadfe2]" />
        <ul className="flex flex-col gap-2 text-xs leading-4">
          <Info icon={Calendar} strong>
            {formatPeriod(item.registrationOpenAt, item.deadline)}
          </Info>
          <Info icon={MapPin}>{`${formatPlace(item)} · ${formatTeam(item)}`}</Info>
          <Info icon={Trophy}>{prize}</Info>
          {item.participantCount !== undefined && (
            <Info icon={Users}>{`${item.participantCount} peserta di Veteran Achieve`}</Info>
          )}
        </ul>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 px-4">
        <Link href={`/lomba/${encodeURIComponent(item.slug)}`} className={BUTTON_SECONDARY}>
          Lihat detail
        </Link>
        <button
          type="button"
          onClick={onRemove}
          disabled={pending}
          aria-label={`Hapus ${item.title} dari bookmark`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#9b1b3d] bg-[#fdf0f3] px-3 text-sm leading-5 font-semibold text-[#7a1530] outline-none transition-colors hover:bg-[#fbdde4] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:opacity-60"
        >
          <Check aria-hidden="true" className="size-4" />
          {pending ? "Menghapus…" : "Tersimpan"}
        </button>
      </div>
    </article>
  );
}

function Info({ icon: Icon, strong, children }: { icon: LucideIcon; strong?: boolean; children: string }) {
  return (
    <li className="flex items-center gap-2">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-[#9b1b3d]" />
      <span className={strong ? "font-semibold text-[#1c1316]" : "font-normal text-[#5c4b50]"}>{children}</span>
    </li>
  );
}
