import BrandLogo from "@/components/BrandLogo";
import SymbolIllustration from "@/components/SymbolIllustration";

export default function HeroBrand() {
  return (
    <div className="flex items-center gap-3 pt-2 lg:flex-col lg:items-start lg:gap-5 lg:pt-0">
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-none lg:gap-5">
        <h1 className="text-[28px] leading-9 font-bold tracking-[-0.14px] lg:text-[64px] lg:leading-[72px] lg:tracking-[-1.28px]">
          <span className="block">Discover.</span>
          <span className="block">Team up.</span>
          <span className="inline-block bg-linear-to-r from-[#e62f5f] to-[#f0a184] bg-clip-text text-transparent">
            Achieve.
          </span>
        </h1>
        <p className="text-sm leading-5 text-[#5c4b50] lg:max-w-[480px] lg:text-lg lg:leading-7">
          Cari lomba, bentuk tim yang saling melengkapi, dan dapat bimbingan
          mentor sampai siap berlomba.
        </p>
      </div>

      {/* Mobile: hanya kartu logo */}
      <div
        aria-hidden="true"
        className="flex h-[69px] w-[162px] shrink-0 items-center justify-center rounded-[18px] bg-white shadow-[0_2px_4px_rgba(42,10,20,0.06),0_16px_32px_-6px_rgba(176,18,63,0.1),0_40px_80px_-16px_rgba(176,18,63,0.14)] max-[359px]:hidden lg:hidden"
      >
        <BrandLogo linked={false} className="h-[41px]" />
      </div>

      <SymbolIllustration className="hidden lg:block" />
    </div>
  );
}
