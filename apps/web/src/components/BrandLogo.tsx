/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  onClick?: () => void;
  className?: string;
  /** false untuk logo dekoratif */
  linked?: boolean;
};

export default function BrandLogo({
  onClick,
  className,
  linked = true,
}: BrandLogoProps) {
  const image = (
    <img
      src="/img/logo-vachive.png"
      alt="Logo Veteran Achieve"
      className={cn(
        "h-8 w-auto object-contain transition-transform duration-200",
        className,
      )}
    />
  );

  if (!linked) return image;

  return (
    <Link href="/" onClick={onClick} className="flex items-center gap-2.5 group">
      {image}
    </Link>
  );
}
