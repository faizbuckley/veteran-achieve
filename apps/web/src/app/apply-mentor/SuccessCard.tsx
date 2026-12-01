/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { pillClass } from "./fields";
import { scheduleSummary, type MentorApplication } from "./validation";

export default function SuccessCard({
  data,
  onLeave,
}: {
  data: MentorApplication;
  onLeave: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const firstName = data.fullName.trim().split(/\s+/)[0];
  const summary = [
    { term: "Status", value: "Menunggu peninjauan", tone: "text-[#6b4b00]" },
    { term: "Bidang", value: data.fields.join(", ") },
    { term: "Jadwal", value: scheduleSummary(data) },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-4 rounded-[24px] border border-[#eadfe2] bg-white px-6 py-8 text-center shadow-[0_16px_32px_rgba(122,21,48,0.12),0_2px_4px_rgba(122,21,48,0.06)] md:gap-5 md:rounded-[32px] md:px-14 md:py-12">
      <img
        src="/img/mentor/mascot-success.png"
        alt=""
        width={200}
        height={192}
        className="h-[154px] w-[160px] object-contain md:h-48 md:w-[200px]"
      />
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-[28px] leading-9 font-bold tracking-[-0.14px] outline-none md:text-[40px] md:leading-[48px] md:tracking-[-0.4px]"
      >
        Pengajuan terkirim!
      </h1>
      <p className="text-base leading-6 text-[#5c4b50] md:hidden">
        Admin akan meninjau pengajuanmu dan mengabari lewat email setelah
        disetujui. Akunmu tetap bisa dipakai seperti biasa.
      </p>
      <p className="hidden text-lg leading-7 text-[#5c4b50] md:block">
        Terima kasih, {firstName}. Admin akan meninjau pengajuanmu dan mengabari
        lewat email setelah disetujui. Sambil menunggu, kamu tetap bisa mencari
        lomba dan bergabung ke tim seperti biasa.
      </p>

      <dl className="hidden w-full flex-col gap-2.5 rounded-[16px] bg-[#fbf7f7] px-6 py-5 text-sm leading-5 md:flex">
        {summary.map(({ term, value, tone }) => (
          <div key={term} className="flex items-start justify-between gap-4">
            <dt className="text-[#7d6a70]">{term}</dt>
            <dd className={cn("text-right font-semibold", tone)}>{value}</dd>
          </div>
        ))}
      </dl>

      <Link
        href="/"
        onClick={onLeave}
        className={cn(
          pillClass.primary,
          "inline-flex w-full items-center justify-center outline-none focus-visible:ring-3 md:w-auto",
        )}
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}
