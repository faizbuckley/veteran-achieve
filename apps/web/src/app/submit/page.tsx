import type { Metadata } from "next";
import { SubmitForm } from "@/components/submit/SubmitForm";

export const metadata: Metadata = {
  title: "Ajukan Lomba — Veteran Achieve",
  description: "Ajukan lomba ke Veteran Achieve. Isi identitas dan data lomba, lalu konfirmasi email. Admin meninjau sebelum lomba tayang.",
};

export default function SubmitPage() {
  return (
    <div className="flex flex-col gap-6 md:gap-10">
      <header className="flex flex-col gap-2 md:gap-3">
        <h1 className="text-3xl leading-10 font-bold tracking-tight md:text-[40px] md:leading-12">Ajukan lomba</h1>
        <p className="max-w-[640px] text-base leading-6 text-[#5c4b50]">
          Isi data penyelenggara dan lomba dalam dua langkah. Setelah email kamu dikonfirmasi, admin akan meninjau
          pengajuanmu. Lomba yang disetujui tayang di Beranda.
        </p>
      </header>
      <SubmitForm />
    </div>
  );
}
