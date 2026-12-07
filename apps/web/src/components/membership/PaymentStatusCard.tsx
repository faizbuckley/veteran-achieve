/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface PaymentStatusCardProps {
  mascot: "bekerja" | "sedih" | "lelah" | "juara";
  title: string;
  amount?: string;
  description: string;
  children: ReactNode;
}

/** Kartu status pembayaran (Figma: "Kartu status"). */
export function PaymentStatusCard({
  mascot,
  title,
  amount,
  description,
  children,
}: PaymentStatusCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Isi halaman berganti tanpa pindah route, jadi fokus dan gulirannya dipindah manual.
  useEffect(() => {
    heading.current?.focus();
  }, [title]);

  return (
    <section className="mx-auto flex w-full max-w-[620px] flex-col items-center gap-3.5 rounded-2xl border border-[#eadfe2] bg-white px-5 py-10 text-center">
      <span aria-hidden="true" className="flex size-28 items-center justify-center">
        <img alt="" src={`/img/membership/eve-${mascot}.svg`} className="max-h-[92%] max-w-[92%]" />
      </span>
      <h1 ref={heading} tabIndex={-1} className="text-2xl leading-8 font-bold text-[#1c1316] outline-none">
        {title}
      </h1>
      {amount && <p className="text-base leading-6 font-semibold text-[#1c1316]">{amount}</p>}
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </section>
  );
}
