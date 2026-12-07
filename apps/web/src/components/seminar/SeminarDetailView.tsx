"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { SeminarBadge } from "@/components/seminar/SeminarCard";
import { SeminarState } from "@/components/seminar/SeminarState";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDeadline, formatFee } from "@/lib/competition-format";
import { formatVenue } from "@/lib/seminar-format";
import { getSeminarById, type SeminarDetail } from "@/lib/seminars";
import { cn } from "@/lib/utils";

const SHELL = "mx-auto flex max-w-[1160px] flex-col gap-5";
const UTILITY =
  "inline-flex min-h-11 items-center gap-2 self-start rounded-lg border border-brand-100 bg-card px-3 text-sm font-semibold outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/50";

function BackLink() {
  return (
    <Link href="/seminar" className={UTILITY}>
      <ChevronLeft aria-hidden="true" className="size-4 text-primary" />
      Kembali ke seminar
    </Link>
  );
}

function Detail({ seminar }: { seminar: SeminarDetail }) {
  const summary = [
    { label: "Jadwal", value: formatDeadline(seminar.startsAt) },
    { label: "Biaya", value: formatFee(seminar.fee) },
    { label: "Format", value: formatVenue(seminar) },
    ...(seminar.speaker ? [{ label: "Pembicara", value: seminar.speaker }] : []),
  ];
  // Tautan dari data hanya dibuka bila http(s).
  const registerUrl = /^https?:\/\//i.test(seminar.registerUrl) ? seminar.registerUrl : null;

  return (
    <article className={SHELL}>
      <BackLink />

      <header className="flex flex-col items-start gap-2">
        <SeminarBadge />
        <h1 className="text-3xl font-bold tracking-tight break-words md:text-[40px] md:leading-12">
          {seminar.title}
        </h1>
        <p className="text-sm font-normal text-muted-foreground">{seminar.organizer}</p>
      </header>

      <dl className="grid gap-2 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {summary.map((item) => (
          <div key={item.label} className="min-w-0 rounded-lg border border-brand-100 bg-card p-3">
            <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-sm font-semibold break-words">{item.value}</dd>
          </div>
        ))}
      </dl>

      <hr className="border-brand-100" />

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-medium">Tentang seminar</h2>
        <p className="text-sm font-normal break-words whitespace-pre-line text-muted-foreground">
          {seminar.description}
        </p>
      </section>

      {registerUrl && (
        <a href={registerUrl} target="_blank" rel="noopener noreferrer" className={UTILITY}>
          <ArrowRight aria-hidden="true" className="size-4 text-primary" />
          Pendaftaran seminar
          <span className="sr-only">(membuka situs penyelenggara di tab baru)</span>
        </a>
      )}
    </article>
  );
}

export function SeminarDetailSkeleton() {
  return (
    <div role="status" className={cn(SHELL, "animate-pulse motion-reduce:animate-none")}>
      <span className="sr-only">Memuat detail seminar…</span>
      <div className="h-11 w-44 rounded-lg bg-brand-50" />
      <div className="h-10 w-3/5 rounded-lg bg-brand-50" />
      <div className="h-4 w-1/3 rounded-full bg-brand-50" />
      <div className="h-16 rounded-lg bg-brand-50" />
      <div className="h-24 rounded-lg bg-brand-50" />
    </div>
  );
}

export function SeminarDetailView({ id }: { id: string }) {
  const load = useCallback(() => getSeminarById(id), [id]);
  const { state, retry } = useAsyncData(load);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      {state.status === "loading" && <SeminarDetailSkeleton />}

      {state.status === "error" && (
        <div className={SHELL}>
          <BackLink />
          <SeminarState
            error
            mascot="sad"
            title="Gagal memuat seminar"
            description="Terjadi kendala saat mengambil data. Coba lagi untuk memuat seminar ini."
            action={
              <Button variant="pill" size="xl" className="px-6 text-base font-semibold" onClick={retry}>
                Coba lagi
              </Button>
            }
          />
        </div>
      )}

      {state.status === "success" &&
        (state.data ? (
          <Detail seminar={state.data} />
        ) : (
          <div className={SHELL}>
            <SeminarState
              mascot="rest"
              title="Seminar tidak ditemukan"
              description="Seminar ini sudah dimulai, ditarik penyelenggara, atau tautannya salah."
              action={
                <Link
                  href="/seminar"
                  className={cn(buttonVariants({ variant: "pill", size: "xl" }), "px-6 text-base font-semibold")}
                >
                  Lihat seminar lain
                </Link>
              }
            />
          </div>
        ))}
    </div>
  );
}
