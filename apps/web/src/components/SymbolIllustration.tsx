/* eslint-disable @next/next/no-img-element */
import BrandLogo from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

// Koordinat mengikuti Figma "Hero/Symbol V" (480×446).
const STARS = [
  { src: "/img/login/star-lg.svg", className: "top-[325.66px] left-[94.27px] size-[18.854px]" },
  { src: "/img/login/star-md.svg", className: "top-[214.25px] left-[402.79px] size-[13.712px]" },
  { src: "/img/login/star-sm.svg", className: "top-[51.42px] left-[171.4px] size-[11.998px]" },
];

const PILLS = [
  {
    label: "Discover",
    icon: "/img/login/icon-search.svg",
    position: "top-[117.26px] left-0 h-[53.96px] w-[112.45px]",
    rotation: "-rotate-6",
    delay: "0s",
  },
  {
    label: "Team up",
    icon: "/img/login/icon-users.svg",
    position: "top-[54.85px] left-[332.21px] h-[51.8px] w-[107.9px]",
    rotation: "rotate-5",
    delay: "-1s",
  },
  {
    label: "Achieve",
    icon: "/img/login/icon-trophy.svg",
    position: "top-[380.13px] left-[342.8px] h-[49.97px] w-[106.3px]",
    rotation: "-rotate-4",
    delay: "-2s",
  },
];

export default function SymbolIllustration({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative h-[446px] w-[480px]", className)}>
      <img
        src="/img/login/hero-circle.svg"
        alt=""
        className="absolute top-[25.71px] left-[42.85px] size-[394.22px] max-w-none"
      />
      <img
        src="/img/login/hero-ring-inner.png"
        alt=""
        className="absolute top-[8.57px] left-[34.28px] size-[411.36px] max-w-none"
      />
      <img
        src="/img/login/hero-ring-outer.png"
        alt=""
        className="absolute -top-[17.14px] left-[8.57px] size-[462.78px] max-w-none"
      />
      {STARS.map((star) => (
        <img
          key={star.src}
          src={star.src}
          alt=""
          className={cn("absolute", star.className)}
        />
      ))}

      <div className="absolute top-[144px] left-[75px] flex h-[151px] w-[349px] items-center justify-center rounded-[34px] bg-white shadow-[0_2px_3px_rgba(42,10,20,0.06),0_14px_27px_-5px_rgba(176,18,63,0.1),0_34px_69px_-14px_rgba(176,18,63,0.14)]">
        <BrandLogo linked={false} className="h-[84px]" />
      </div>

      {PILLS.map((pill) => (
        <div
          key={pill.label}
          style={{ animationDelay: pill.delay }}
          className={cn(
            "absolute flex items-center justify-center motion-safe:animate-pillar-float",
            pill.position,
          )}
        >
          <div
            className={cn(
              "flex flex-none items-center gap-[7px] rounded-full border border-[#fbdde4] bg-white py-[8.5px] pr-[13.7px] pl-[10.3px] shadow-[0_1px_2px_rgba(42,10,20,0.05),0_9px_21px_-3px_rgba(176,18,63,0.08),0_24px_48px_-10px_rgba(176,18,63,0.1)]",
              pill.rotation,
            )}
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-[#9b1b3d]">
              <img src={pill.icon} alt="" />
            </span>
            <span className="text-xs leading-[17px] font-semibold whitespace-nowrap">
              {pill.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
