import { cn } from "@/lib/utils";

const PILL =
  "h-12 gap-2 rounded-full! border-[1.5px] px-6 text-base leading-6 font-semibold transition-all focus-visible:border-[#cf2a56] focus-visible:ring-[#cf2a56]/30 disabled:cursor-not-allowed disabled:opacity-60";

export const pillClass = {
  primary: cn(
    PILL,
    "bg-[#9b1b3d] text-white hover:-translate-y-0.5 hover:bg-[#9b1b3d] hover:text-white hover:shadow-[0_10px_24px_-6px_rgba(155,27,61,0.45)] active:translate-y-0 active:bg-[#7a1530]",
  ),
  secondary: cn(
    PILL,
    "border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3] hover:text-[#9b1b3d]",
  ),
  ghost: cn(
    PILL,
    "bg-transparent text-[#9b1b3d] hover:bg-[#fdf0f3] hover:text-[#9b1b3d]",
  ),
};
