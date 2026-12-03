"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const CATEGORIES = ["Saran dan masukan", "Mentor", "Bug"];

/** Form Customer Service (Figma: "Overlay · Customer Service"). */
export function ReportDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="report-title"
      className="m-auto max-h-[calc(100vh-2rem)] w-[min(35rem,calc(100vw-2rem))] rounded-2xl border border-[#eadfe2] bg-card p-6 text-foreground backdrop:bg-slate-900/45"
    >
      {/* Belum ada endpoint laporan di backend, jadi form belum bisa dikirim. */}
      <form onSubmit={(e) => e.preventDefault()} className="flex flex-col items-start gap-4">
        <h2 id="report-title" className="text-2xl font-bold tracking-tight">
          Customer Service
        </h2>
        <p className="text-base font-normal text-muted-foreground">
          Pilih kategori dan jelaskan masalahnya. Kamu bisa memantau status setelah laporan dikirim.
        </p>
        <div role="group" aria-label="Kategori" className="flex flex-wrap gap-2">
          {CATEGORIES.map((option) => (
            <Button
              key={option}
              variant={option === category ? "pill" : "pill-outline"}
              size="lg"
              aria-pressed={option === category}
              onClick={() => setCategory(option)}
              className="px-4.5 font-semibold"
            >
              {option}
            </Button>
          ))}
        </div>
        <p className="font-semibold">{category}</p>
        <label className="flex w-full flex-col gap-4 rounded-2xl border border-[#eadfe2] p-6 font-semibold">
          Deskripsi laporan · wajib
          <textarea
            required
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan masalahnya"
            className="w-full resize-y rounded-lg border border-[#eadfe2] p-3 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          />
        </label>
        <div className="flex w-full flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Button
            variant="pill-outline"
            size="lg"
            className="px-4.5 font-semibold"
            onClick={() => fileRef.current?.click()}
          >
            Tambahkan screenshot
          </Button>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {file?.name ?? "Belum ada lampiran"}
          </span>
        </div>
        <p id="report-unavailable" className="w-full text-right text-sm text-muted-foreground">
          Pengiriman laporan belum tersedia.
        </p>
        <div className="flex w-full justify-end gap-2">
          <Button variant="pill-outline" size="xl" className="px-6 text-base font-semibold" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="pill"
            size="xl"
            disabled
            aria-describedby="report-unavailable"
            className="px-6 text-base font-semibold"
          >
            Kirim laporan
          </Button>
        </div>
      </form>
    </dialog>
  );
}
