/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

export const CARD = "rounded-2xl border border-[#eadfe2] bg-white";

const PRIMARY =
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold outline-none transition duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

export const BUTTON = {
  primary: `${PRIMARY} bg-[#9b1b3d] text-white hover:bg-[#7a1530]`,
  secondary: `${PRIMARY} border-[1.5px] border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3]`,
  ghost: `${PRIMARY} text-[#9b1b3d] hover:bg-white/70`,
};

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between sm:gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">
          {title}
        </h1>
        <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>
      </div>
      {action}
    </header>
  );
}

const FOOTER_ART = ["pertumbuhan", "target", "peta-jalan", "mentoring"];

/** Ilustrasi garis di dasar halaman (Figma: "Ilustrasi footer"). */
export function FooterArt() {
  return (
    <div aria-hidden="true" className="pointer-events-none mt-auto hidden justify-center gap-6 overflow-hidden opacity-12 lg:flex">
      {FOOTER_ART.map((name) => (
        <img
          key={name}
          alt=""
          src={`/img/membership/footer-${name}.svg`}
          className="h-[84px] w-[280px] min-w-0 shrink"
        />
      ))}
    </div>
  );
}
