/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { pillClass } from "./fields";

/** Desktop: dialog di tengah. Mobile: sheet dari bawah. */
export default function CancelDialog({
  open,
  onKeep,
  onDiscard,
}: {
  open: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="cancel-title"
      aria-describedby="cancel-description"
      // Escape dan klik latar sama dengan "Lanjut mengisi".
      onCancel={(event) => {
        event.preventDefault();
        onKeep();
      }}
      onClose={() => {
        if (open) onKeep();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onKeep();
      }}
      className="m-0 mt-auto w-full max-w-none rounded-t-[28px] bg-white p-0 text-[#1c1316] shadow-[0_-8px_56px_-8px_rgba(176,18,63,0.18)] backdrop:bg-[rgba(28,18,23,0.38)] open:animate-in open:fade-in open:slide-in-from-bottom-8 motion-reduce:open:animate-none md:m-auto md:w-[480px] md:rounded-[24px] md:shadow-[0_24px_56px_-8px_rgba(176,18,63,0.18)]"
    >
      <div className="relative flex flex-col gap-4 px-6 pt-7 pb-9 md:px-8 md:pt-8 md:pb-7">
        <span
          aria-hidden="true"
          className="absolute top-3 left-1/2 h-1 w-10 -translate-x-1/2 rounded-[2px] bg-[#e8d3d9] md:hidden"
        />
        <img
          src="/img/mentor/mascot-confused.png"
          alt=""
          width={75}
          height={69}
          className="h-[69px] w-[75px] object-contain"
        />
        <h2 id="cancel-title" className="text-[22px] leading-[normal] font-bold md:text-2xl md:leading-[normal]">
          Batalkan pengajuan?
        </h2>
        <p id="cancel-description" className="text-[15px] leading-[normal] text-[#5c4b50]">
          Isian yang sudah kamu tulis belum tersimpan dan akan hilang kalau kamu
          keluar sekarang.
        </p>
        <div className="flex flex-col gap-3 md:flex-row-reverse">
          <Button
            type="button"
            variant="ghost"
            onClick={onKeep}
            className={pillClass.primary}
          >
            Lanjut mengisi
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onDiscard}
            className={pillClass.ghost}
          >
            Ya, batalkan
          </Button>
        </div>
      </div>
    </dialog>
  );
}
