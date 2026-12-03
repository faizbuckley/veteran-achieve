/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

// Ilustrasi garis "Kampus & Lomba" dari Figma: [nama, inset bingkai, inset gambar].
const PIECES = [
  ["campus", "22.22% 64.67% 17.22% 7.33%", "-0.46% -0.3%"],
  ["flagpole", "16.39% 91% 17.22% 3.67%", "-0.42% -1.56%"],
  ["podium", "63.61% 39.42% 17.22% 39.75%", "-1.45% -0.4%"],
  ["trophy", "34.72% 46.25% 40% 46.58%", "-1.1% -1.16%"],
  ["student-left", "36.25% 25.75% 17.22% 67.33%", "-0.6% -1.2%"],
  ["student-middle", "34.1% 18.67% 17.22% 74.5%", "-0.57% -1.22%"],
  ["student-right", "34.01% 7.92% 17.22% 83.75%", "-0.57% -1%"],
  ["confetti", "17.5% 6.92% 58.33% 39.58%", "-1.15% -0.16%"],
] as const;

interface LineIllustrationProps {
  /** "hero" bergaris terang untuk latar gelap, "header" untuk latar terang. */
  tone: "hero" | "header";
  className?: string;
}

export function LineIllustration({ tone, className }: LineIllustrationProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none overflow-hidden", className)}>
      {PIECES.map(([name, frame, image]) => (
        <div key={name} className="absolute" style={{ inset: frame }}>
          <div className="absolute" style={{ inset: image }}>
            <img alt="" src={`/img/lomba/${tone}/${name}.svg`} className="block size-full max-w-none" />
          </div>
        </div>
      ))}
    </div>
  );
}
