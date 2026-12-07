/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { LineIllustration } from "@/components/lomba/LineIllustration";
import { formatRupiah, planFeatures, planPeriod, type PlanCopy, type PlanId } from "@/data/membership";
import type { ServerPlan } from "@/lib/membership";
import { cn } from "@/lib/utils";

const CTA =
  "flex w-full items-center justify-center rounded-full px-6 py-3 text-base leading-6 font-semibold outline-none";
const CTA_LINK =
  "transition duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

const THEMES: Record<
  PlanId,
  {
    card: string;
    title: string;
    muted: string;
    badge: string;
    check: string;
    cta: string;
    mascot: string;
    mascotSize: number;
  }
> = {
  rookie: {
    card: "p-8 border border-[#eadfe2] bg-linear-to-b from-white via-[#fdf0f3] via-60% to-[#fbdde4]",
    title: "text-[#1c1316]",
    muted: "text-[#5c4b50]",
    badge: "",
    check: "/img/membership/check.svg",
    cta: "border-[1.5px] border-[#eadfe2] bg-white text-[#7d6a70]",
    mascot: "/img/membership/eve-melambai.svg",
    mascotSize: 80,
  },
  contender: {
    card: "p-[31px] border-2 border-[#f5b8c6] bg-[linear-gradient(131.5deg,#fac9a8_0%,#f7b3c4_71.4%)] shadow-[0_10px_28px_-4px_rgba(153,26,61,0.14)]",
    title: "text-[#1c1316]",
    muted: "text-[#5c4b50]",
    badge: "bg-[#fdf0f3] text-[#7a1530]",
    check: "/img/membership/check.svg",
    cta: "border-[1.5px] border-[#9b1b3d] bg-[#9b1b3d] text-white hover:border-[#7a1530] hover:bg-[#7a1530]",
    mascot: "/img/membership/eve-jempol.svg",
    mascotSize: 88,
  },
  champion: {
    card: "p-[33px] bg-[linear-gradient(131.2deg,#cf2a56_0%,#9b1b3d_39.3%,#6a1430_71.4%)] shadow-[0_18px_40px_-4px_rgba(107,20,48,0.35)]",
    title: "text-white",
    muted: "text-white/88",
    badge: "bg-[#ffc857] text-[#1c1316]",
    check: "/img/membership/check-gold.svg",
    cta: "border-[1.5px] border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3]",
    mascot: "/img/membership/eve-juara.svg",
    mascotSize: 84,
  },
};

function Decoration({ id }: { id: PlanId }) {
  if (id === "rookie") {
    return (
      <LineIllustration
        tone="header"
        className="absolute bottom-15 left-[calc(50%+47px)] h-[198px] w-[755px] -translate-x-1/2 opacity-18"
      />
    );
  }
  return (
    <img
      alt=""
      src={`/img/membership/line-${id === "contender" ? "tim" : "prestasi"}.svg`}
      className={cn(
        "absolute bottom-15 left-1/2 max-w-none -translate-x-1/2",
        id === "contender" ? "h-[233px] w-[777px] opacity-30" : "h-[226px] w-[753px]",
      )}
    />
  );
}

export function PlanCard({
  copy: plan,
  server,
  current,
  blocked,
}: {
  copy: PlanCopy;
  server: ServerPlan;
  current: boolean;
  /** Alasan paket tidak bisa dibeli, mis. sudah Champion. */
  blocked?: string;
}) {
  const theme = THEMES[plan.id];
  const features = planFeatures(plan, server);

  return (
    <article
      aria-labelledby={`plan-${plan.id}`}
      className={cn("relative flex min-h-[424px] flex-col overflow-hidden rounded-3xl", theme.card)}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Decoration id={plan.id} />
        {/* Pembungkus persegi seperti di Figma; gambarnya tetap berukuran proporsional. */}
        <span
          className="absolute top-1.5 right-2.5 flex items-center justify-center"
          style={{ width: theme.mascotSize, height: theme.mascotSize }}
        >
          <img alt="" src={theme.mascot} className="max-h-[92%] max-w-[92%]" />
        </span>
      </div>

      <div className="relative flex flex-1 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h2 id={`plan-${plan.id}`} className={cn("text-xl leading-7 font-medium", theme.title)}>
              {plan.name}
            </h2>
            {plan.badge && (
              <span className={cn("rounded-full px-2.5 py-1 text-xs leading-4", theme.badge)}>
                {plan.badge}
              </span>
            )}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span
              className={cn(
                "font-display text-[40px] leading-12 font-bold tracking-[-0.4px]",
                theme.title,
              )}
            >
              {server.price === 0 ? "Gratis" : formatRupiah(server.price)}
            </span>
            <span className={cn("text-sm leading-5 font-normal", theme.muted)}>{planPeriod(server)}</span>
          </p>
          <p className={cn("text-sm leading-5 font-normal", theme.muted)}>{plan.description}</p>
        </div>

        <ul className="flex flex-col gap-3">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5">
              <img alt="" src={theme.check} width={20} height={20} className="shrink-0" />
              <span className={cn("text-sm leading-5 font-normal", theme.muted)}>{feature}</span>
            </li>
          ))}
        </ul>

        {current ? (
          <p className={cn(CTA, "mt-auto", theme.cta)}>Paket kamu saat ini</p>
        ) : !plan.checkout ? (
          <p className={cn("mt-auto text-center text-sm leading-5", theme.muted)}>
            Kembali ke paket ini otomatis saat masa aktif paket berbayar habis.
          </p>
        ) : blocked ? (
          <p className={cn(CTA, "mt-auto opacity-70", theme.cta)}>{blocked}</p>
        ) : (
          <Link
            href={`/membership/checkout?paket=${plan.id}`}
            className={cn(CTA, CTA_LINK, "mt-auto", theme.cta)}
          >
            Pilih {plan.name}
          </Link>
        )}
      </div>
    </article>
  );
}
