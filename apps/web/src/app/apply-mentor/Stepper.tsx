import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { STEP_TITLES, type Step } from "./validation";

export default function Stepper({ step }: { step: Step }) {
  const percent = step === 3 ? 100 : step * 33;

  return (
    <>
      {/* Desktop: tiga titik langkah */}
      <ol className="hidden items-center gap-3 md:flex">
        {STEP_TITLES.map((title, index) => {
          const number = index + 1;
          const done = number < step;
          const active = number === step;
          return (
            <Fragment key={title}>
              <li
                aria-current={active ? "step" : undefined}
                className="flex items-center gap-2.5"
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border text-sm leading-5 font-semibold",
                    done || active
                      ? "border-[#9b1b3d] bg-[#9b1b3d] text-white"
                      : "border-[#eadfe2] bg-white text-[#7d6a70]",
                    active && "shadow-[0_0_72px_10px_rgba(230,47,95,0.45)]",
                  )}
                >
                  {done ? <span aria-label="Selesai">✓</span> : number}
                </span>
                <span
                  className={cn(
                    "relative text-sm leading-5 font-semibold whitespace-nowrap",
                    done
                      ? "text-[#7a1530]"
                      : active
                        ? "text-[#1c1316]"
                        : "text-[#7d6a70]",
                  )}
                >
                  {title}
                </span>
              </li>
              {number < STEP_TITLES.length && (
                <li
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 min-w-3 flex-1 rounded-[1px]",
                    done ? "bg-[#9b1b3d]" : "bg-[#eadfe2]",
                  )}
                />
              )}
            </Fragment>
          );
        })}
      </ol>

      {/* Mobile: stepper ringkas */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm leading-5 font-semibold">
            Langkah {step} dari {STEP_TITLES.length} · {STEP_TITLES[step - 1]}
          </p>
          <p className="text-xs leading-4 font-medium text-[#7a1530]">
            {percent}%
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Progres pengajuan"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 overflow-hidden rounded-[3px] bg-[#fdf0f3]"
        >
          <div
            className="h-full rounded-[3px] bg-[#9b1b3d] transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </>
  );
}
