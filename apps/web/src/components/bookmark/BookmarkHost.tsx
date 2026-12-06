"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { clearBookmarkError, closeQuotaDialog, useBookmarks } from "@/hooks/useBookmarks";

const PRIMARY =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#9b1b3d] px-6 text-base font-semibold text-white outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#7a1530] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";
const SECONDARY =
  "inline-flex min-h-12 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-6 text-base font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

const NUMBER_WORDS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh"];

/** Dipasang sekali di AppLayout: dialog kuota penuh dan pesan gagal simpan/hapus bookmark. */
export function BookmarkHost() {
  const { quotaFull, error, quota, plan } = useBookmarks();

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(clearBookmarkError, 4000);
    return () => clearTimeout(timer);
  }, [error]);

  return (
    <>
      {quotaFull && <QuotaFullDialog max={plan?.maxBookmarks ?? quota.max} planName={plan?.name ?? "Free"} />}
      <div role="status" className="pointer-events-none fixed inset-x-4 top-18 z-50 flex justify-end md:top-6 md:right-8">
        {error && (
          <p className="w-full max-w-95 rounded-2xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(77,13,26,0.25)]">
            {error}
          </p>
        )}
      </div>
    </>
  );
}

/** Figma: dialog "Bookmark kamu sudah penuh" (node 383:8416). */
function QuotaFullDialog({ max, planName }: { max: number | null; planName: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const limit = max === null ? "" : `maksimal ${NUMBER_WORDS[max] ?? max} lomba`;

  return (
    <dialog
      ref={ref}
      onClose={closeQuotaDialog}
      aria-labelledby="bookmark-penuh"
      className="m-auto w-[min(552px,calc(100vw-2rem))] rounded-2xl border border-[#eadfe2] bg-white p-6 text-[#1c1316] backdrop:bg-slate-900/45"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 id="bookmark-penuh" className="text-2xl leading-8 font-bold tracking-[-0.12px]">
            Bookmark kamu sudah penuh
          </h2>
          <p className="text-sm leading-5 font-normal text-[#5c4b50]">
            Akun {planName} bisa menyimpan {limit}. Hapus satu bookmark sebelum menyimpan yang lain.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => ref.current?.close()} className={SECONDARY}>
            Tutup
          </button>
          <Link href="/bookmark" onClick={() => ref.current?.close()} className={PRIMARY}>
            Kelola bookmark
          </Link>
          <Link href="/membership" onClick={() => ref.current?.close()} className={PRIMARY}>
            Lihat paket Contender
          </Link>
        </div>
      </div>
    </dialog>
  );
}
