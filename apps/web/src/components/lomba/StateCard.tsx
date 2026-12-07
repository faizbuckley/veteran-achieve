import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StateCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: "neutral" | "error";
  children?: ReactNode;
}

/** Kartu untuk keadaan kosong, gagal, dan tidak ditemukan. */
export function StateCard({
  icon: Icon,
  title,
  description,
  tone = "neutral",
  children,
}: StateCardProps) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-start gap-4 rounded-2xl border border-brand-100 p-6",
        tone === "error" ? "bg-red-50" : "bg-card",
      )}
    >
      <Icon aria-hidden="true" className="size-6 text-primary" />
      <h2 className="text-xl font-medium">{title}</h2>
      <p className="text-sm font-normal text-muted-foreground">{description}</p>
      {children}
    </div>
  );
}
