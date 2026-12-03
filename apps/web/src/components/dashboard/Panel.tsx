import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-9 items-center gap-1 self-start rounded-lg text-sm font-semibold text-brand-700 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {children}
      <ChevronRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

interface PanelProps {
  title: string;
  /** Tautan di sebelah kanan judul. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, action, className, children }: PanelProps) {
  return (
    <section
      className={cn("flex flex-col gap-2 rounded-2xl border border-brand-100 bg-card p-4", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
