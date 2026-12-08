"use client";

import ConfirmDialog from "./ConfirmDialog";

/** Konfirmasi keluar dari form saat isian belum terkirim. */
export default function CancelDialog({
  open,
  onKeep,
  onDiscard,
}: {
  open: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      title="Batalkan pengajuan?"
      description="Isian yang sudah kamu tulis belum tersimpan dan akan hilang kalau kamu keluar sekarang."
      keepLabel="Lanjut mengisi"
      confirmLabel="Ya, batalkan"
      onKeep={onKeep}
      onConfirm={onDiscard}
    />
  );
}
