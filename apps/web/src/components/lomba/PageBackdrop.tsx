/* eslint-disable @next/next/no-img-element */
import { LineIllustration } from "@/components/lomba/LineIllustration";

const BLOOMS = [
  { name: "cream", box: "top-[-160px] left-[35%] right-[22.24%] h-[300px]", image: "-53.33% -30.77%" },
  { name: "brand", box: "top-[-220px] left-[-13.16%] right-[67.11%] h-[400px]", image: "-40% -28.57%" },
  { name: "peach", box: "top-[-200px] left-[57.24%] right-[-8.22%] h-[420px]", image: "-38.1% -25.81%" },
];

/**
 * Latar header halaman lomba. Margin negatifnya mengikuti padding <main> di AppLayout.
 * Pembungkus halaman harus `relative isolate`.
 */
export function PageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-6 -top-18 -z-10 h-[560px] overflow-hidden mask-b-from-60% md:-top-5 lg:-inset-x-8"
    >
      <div className="absolute inset-0 bg-linear-to-b from-brand-100 via-brand-50 to-transparent" />
      {BLOOMS.map((bloom) => (
        <div key={bloom.name} className={`absolute ${bloom.box}`}>
          <div className="absolute" style={{ inset: bloom.image }}>
            <img alt="" src={`/img/lomba/header/bloom-${bloom.name}.svg`} className="block size-full max-w-none" />
          </div>
        </div>
      ))}
      <img
        alt=""
        src="/img/lomba/header/grid.png"
        className="absolute inset-x-0 top-0 h-[720px] w-full max-w-none object-cover opacity-35"
      />
      <div className="absolute inset-x-0 top-[-24px] h-[608px]">
        <img
          alt=""
          src="/img/lomba/header/ornament.svg"
          className="block h-[1216px] w-full max-w-none object-cover object-left-top"
        />
      </div>
      <LineIllustration
        tone="header"
        className="absolute top-5 left-[196px] hidden h-[300px] w-[1000px] opacity-9 lg:block"
      />
    </div>
  );
}
