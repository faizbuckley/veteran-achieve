/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import ApplyMentorFlow from "./ApplyMentorFlow";

export const metadata: Metadata = {
  title: "Daftar Jadi Mentor — Veteran Achieve",
  description:
    "Bagikan pengalaman lombamu ke tim lain. Isi tiga langkah singkat, lalu admin akan meninjau pengajuanmu.",
};

export default function ApplyMentorPage() {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[linear-gradient(180deg,#ffffff_0%,#fef3f2_45%,#fce4e7_80%,#f9d4df_100%)] font-normal text-[#1c1316] selection:bg-[#f5b8c6]">
      <AmbientBackground />
      <Navbar />

      {/* Navbar melayang (fixed), jadi jarak atasnya = tinggi navbar + jeda Figma. */}
      <main className="mx-auto w-full max-w-[1264px] flex-1 px-5 pt-27 pb-12 md:px-8 md:pt-31 md:pb-24">
        <ApplyMentorFlow />
      </main>

      <footer className="mx-auto flex w-full max-w-[1264px] flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between md:px-8">
        <img
          src="/img/mentor/logo-upnvj.png"
          alt="Kampus Bela Negara UPNVJ"
          width={128}
          height={32}
          className="h-16 w-64 object-contain"
        />
        <div className="flex gap-4 text-xs leading-4 font-medium">
          <p className="text-[#7d6a70]">© 2026 Veteran Achieve</p>
          <a href="/privacy" className="text-[#5c4b50] hover:text-[#7a1530]">
            Kebijakan Privasi
          </a>
        </div>
      </footer>
    </div>
  );
}

// Latar dekoratif dari Figma. Posisi dan ukuran dalam persen lebar layar.
function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 bottom-0 h-[700px] md:h-[900px]">
        <div className="absolute inset-[0_-36.07%_-34.55%_-32.36%] md:hidden">
          <img
            src="/img/mentor/bg-ambient-mobile.svg"
            alt=""
            className="size-full"
          />
        </div>
        <div className="absolute inset-[-9.96%_-32.07%_-62.11%_-37.21%] hidden md:block">
          <img src="/img/mentor/bg-ambient.svg" alt="" className="size-full" />
        </div>
      </div>
      <img
        src="/img/mentor/bg-horizon-highlight-mobile.svg"
        alt=""
        className="absolute bottom-24 left-[44.1%] h-[19px] w-[35.7%] md:hidden"
      />
      <img
        src="/img/mentor/bg-horizon-glow-mobile.svg"
        alt=""
        className="absolute bottom-[59px] left-[9.5%] h-[75px] w-[91.6%] md:hidden"
      />
      <img
        src="/img/mentor/bg-horizon-highlight.svg"
        alt=""
        className="absolute bottom-[68px] left-[42.65%] hidden h-[31px] w-[44.27%] md:block"
      />
      <img
        src="/img/mentor/bg-horizon-glow.svg"
        alt=""
        className="absolute bottom-[5px] -left-[0.56%] hidden h-[133px] w-[96.3%] md:block"
      />
    </div>
  );
}
