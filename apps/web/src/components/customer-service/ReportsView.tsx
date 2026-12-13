"use client";

import Link from "next/link";
import { useState } from "react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { ReportDialog } from "@/components/customer-service/ReportDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { isExternalMentor } from "@/lib/roles";
import { cn } from "@/lib/utils";

export function ReportsView() {
  const [open, setOpen] = useState(false);
  const externalMentor = isExternalMentor(useAuth().user);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Laporan saya</h1>
          <p className="text-base font-normal text-muted-foreground">
            Pantau laporan yang kamu kirim ke tim Veteran Achieve.
          </p>
        </header>

        <section className="flex flex-col items-start gap-4 rounded-2xl border border-[#eadfe2] p-6">
          <h2 className="text-xl font-medium">Belum ada laporan</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href={externalMentor ? "/mentor" : "/beranda"}
              className={cn(buttonVariants({ variant: "pill-outline", size: "xl" }), "px-6 text-base font-semibold")}
            >
              {externalMentor ? "Kembali ke Dashboard" : "Kembali ke Beranda"}
            </Link>
            <Button variant="pill" size="xl" className="px-6 text-base font-semibold" onClick={() => setOpen(true)}>
              Buat laporan
            </Button>
          </div>
        </section>
      </div>
      {open && <ReportDialog onClose={() => setOpen(false)} />}
    </div>
  );
}
