"use client";

import Link from "next/link";
import { ArrowLeft, Construction, Sparkles } from "lucide-react";
import { AppLayout } from "@/layouts/AppLayout";

export interface ComingSoonModuleProps {
  title: string;
  description: string;
  badge?: string;
  backHref?: string;
  backLabel?: string;
}

export function ComingSoonModule({
  title,
  description,
  badge = "Coming Soon",
  backHref = "/beranda",
  backLabel = "Kembali ke Beranda",
}: ComingSoonModuleProps) {
  return (
    <AppLayout>
      <div className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-2 py-8">
        <section className="w-full rounded-2xl border border-rose-100/90 bg-white p-8 text-center shadow-2xs sm:p-10">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-[#991B22] ring-1 ring-rose-200/70">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{badge}</span>
          </div>

          <div className="mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/80 text-[#991B22] ring-1 ring-rose-200/80">
            <Construction className="h-7 w-7" strokeWidth={1.8} />
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>

          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
            {description}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-xl bg-[#991B22] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#7D151B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{backLabel}</span>
            </Link>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}