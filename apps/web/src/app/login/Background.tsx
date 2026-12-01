/* eslint-disable @next/next/no-img-element */

// Latar dekoratif dari frame Login (mobile 390px dan desktop 1440px).
// Posisi dan ukuran dalam persen lebar layar.
export default function Background() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 bottom-0 h-[700px] md:h-[900px]">
        <div className="absolute inset-[-3.57%_-60.44%_-40.54%_-66.12%] md:hidden">
          <img src="/img/login/bg-ambient-mobile.svg" alt="" className="size-full" />
        </div>
        <div className="absolute inset-[0_-18.9%_-48.82%_-16.02%] hidden md:block">
          <img src="/img/login/bg-ambient.svg" alt="" className="size-full" />
        </div>
      </div>

      <img
        src="/img/login/bg-horizon-highlight-mobile.svg"
        alt=""
        className="absolute bottom-24 left-[31.04%] h-[19px] w-[33.28%] -rotate-[0.87deg] md:hidden"
      />
      <img
        src="/img/login/bg-horizon-glow-mobile.svg"
        alt=""
        className="absolute bottom-[59px] left-[7.99%] h-[80px] w-[99.03%] rotate-[0.24deg] md:hidden"
      />
      <img
        src="/img/login/bg-horizon-highlight.svg"
        alt=""
        className="absolute bottom-[69px] left-[16.5%] hidden h-[31px] w-[39.4%] -rotate-[1.19deg] md:block"
      />
      <img
        src="/img/login/bg-horizon-glow.svg"
        alt=""
        className="absolute -bottom-[3px] left-[6%] hidden h-[128px] w-[91.2%] rotate-[1.04deg] md:block"
      />

      {/* Ornamen garis putus-putus, sejajar dengan konten 1200px */}
      <div className="absolute inset-x-0 top-[88px] bottom-[72px] hidden overflow-hidden lg:block">
        <img
          src="/img/login/grid-lines.svg"
          alt=""
          className="absolute top-0 left-1/2 size-[1440px] max-w-none -translate-x-1/2"
        />
      </div>
    </div>
  );
}
