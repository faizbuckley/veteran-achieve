/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { pillClass } from "./buttons";

/**
 * Dialog konfirmasi halaman Jadi Mentor. Desktop: dialog di tengah. Mobile: sheet dari bawah.
 * Escape dan klik latar sama dengan tombol `keepLabel` (pilihan aman).
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  keepLabel,
  confirmLabel,
  emphasis = "keep",
  onKeep,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  keepLabel: string;
  confirmLabel: string;
  /** Tombol mana yang tampil sebagai tombol utama. */
  emphasis?: "keep" | "confirm";
  onKeep: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Fokus awal selalu di pilihan aman, agar Enter tidak langsung menjalankan aksi.
      keepRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const keep = (
    <Button
      key="keep"
      ref={keepRef}
      type="button"
      variant="ghost"
      onClick={onKeep}
      className={emphasis === "keep" ? pillClass.primary : pillClass.ghost}
    >
      {keepLabel}
    </Button>
  );
  const confirm = (
    <Button
      key="confirm"
      type="button"
      variant="ghost"
      onClick={onConfirm}
      className={emphasis === "confirm" ? pillClass.primary : pillClass.ghost}
    >
      {confirmLabel}
    </Button>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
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
          src="/img/mentor/eve-berpikir.png"
          alt=""
          width={75}
          height={75}
          className="size-[75px] object-contain"
        />
        <h2 id={`${id}-title`} className="text-[22px] leading-[normal] font-bold md:text-2xl md:leading-[normal]">
          {title}
        </h2>
        <p id={`${id}-description`} className="text-[15px] leading-[normal] break-words text-[#5c4b50]">
          {description}
        </p>
        {/* Tombol utama di urutan pertama: kanan di desktop, atas di mobile. */}
        <div className="flex flex-col gap-3 md:flex-row-reverse">
          {emphasis === "keep" ? [keep, confirm] : [confirm, keep]}
        </div>
      </div>
    </dialog>
  );
}
