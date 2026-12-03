/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

interface SeminarStateProps {
  mascot: "rest" | "sad";
  title: string;
  description: string;
  /** Tombol di bawah kartu. */
  action: ReactNode;
  error?: boolean;
}

/** Kartu bermaskot untuk keadaan kosong, gagal, dan tidak ditemukan. */
export function SeminarState({ mascot, title, description, action, error }: SeminarStateProps) {
  return (
    <div
      role={error ? "alert" : undefined}
      className="flex flex-col items-center gap-4 rounded-2xl border border-brand-100 p-6"
    >
      <div className="flex w-full max-w-130 flex-col items-center gap-3 rounded-2xl border border-brand-100 bg-card px-7 py-9 text-center">
        <img alt="" src={`/img/seminar/mascot-${mascot}.png`} width={112} height={112} />
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm font-normal text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
