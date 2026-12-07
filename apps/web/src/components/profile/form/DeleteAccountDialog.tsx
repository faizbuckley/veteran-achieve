"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ErrorText, TextField } from "@/components/profile/form/fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { deleteAccount } from "@/lib/profile";

const CONFIRM_WORD = "HAPUS";

export function DeleteAccountDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { logout } = useAuth();
  const [word, setWord] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (word !== CONFIRM_WORD || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
    } catch {
      setError("Akun belum terhapus. Periksa koneksimu, lalu coba lagi.");
      setDeleting(false);
      return;
    }
    // Akun sudah hilang: bersihkan sesi di sisi web dan kembali ke login.
    await logout();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-account-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onClose();
      }}
      onKeyDown={(event) => event.key === "Escape" && event.nativeEvent.stopPropagation()}
      className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-3xl bg-card p-8 text-foreground shadow-[0_16px_32px_rgba(176,18,63,0.1),0_40px_80px_rgba(176,18,63,0.14)] backdrop:bg-slate-950/40"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <h2 id="delete-account-title" className="text-2xl font-bold break-words">
          Hapus akun {name} secara permanen?
        </h2>
        <p className="text-sm font-normal text-muted-foreground">
          Profil, keahlian, bookmark, dan notifikasimu akan dihapus dan tidak bisa dikembalikan.
          Transaksi tetap tercatat untuk keperluan audit.
        </p>
        <TextField
          label={`Ketik ${CONFIRM_WORD} untuk konfirmasi`}
          required
          autoComplete="off"
          value={word}
          onChange={(event) => setWord(event.target.value)}
        />
        {error && <ErrorText>{error}</ErrorText>}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            size="xl"
            className="rounded-full px-6 text-base font-semibold text-primary"
            disabled={deleting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="pill"
            size="xl"
            className="px-6 text-base font-semibold"
            disabled={word !== CONFIRM_WORD || deleting}
          >
            {deleting ? "Menghapus…" : "Hapus akun"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
