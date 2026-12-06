"use client";

import { useCallback, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, CircleAlert, ExternalLink, SearchX } from "lucide-react";
import { BookmarkButton } from "@/components/lomba/BookmarkButton";
import { CompetitionBranches } from "@/components/lomba/CompetitionBranches";
import { CompetitionCover } from "@/components/lomba/CompetitionCover";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { StatusBadge } from "@/components/lomba/StatusBadge";
import { Button, CopyButton, buttonVariants } from "@/components/ui/button";
import type { CompetitionDetail } from "@/data/competitions";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  LEVEL_LABEL,
  formatDeadline,
  formatFee,
  formatLongDate,
  formatPlace,
  formatRupiah,
  formatTeam,
  getStatus,
} from "@/lib/competition-format";
import { getCompetitionBySlug } from "@/lib/competitions";
import { cn } from "@/lib/utils";

const SHELL = "mx-auto flex max-w-6xl flex-col gap-6";

function BackLink() {
  return (
    <Link
      href="/lomba"
      className={cn(
        buttonVariants({ variant: "pill-outline", size: "lg" }),
        "self-start px-4 font-semibold",
      )}
    >
      <ArrowLeft aria-hidden="true" />
      Kembali ke daftar lomba
    </Link>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-card p-6">
      <h2 className="text-xl font-medium">{title}</h2>
      {children}
    </section>
  );
}

function ActionPanel({ competition, now }: { competition: CompetitionDetail; now: number }) {
  const status = getStatus(competition, now);
  const accepting = status === "open" || status === "closing";

  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-5 lg:self-start">
      <CompetitionCover
        competition={competition}
        alt={`Poster ${competition.title}`}
        className="aspect-[768/712] w-full rounded-2xl border border-brand-100"
      />
      {accepting ? (
        <a
          href={competition.registerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "pill", size: "xl" }), "font-semibold")}
        >
          Daftar sekarang
          <ExternalLink aria-hidden="true" />
        </a>
      ) : (
        <Button variant="pill" size="xl" disabled className="font-semibold">
          {status === "upcoming" && competition.registrationOpenAt
            ? `Dibuka ${formatLongDate(competition.registrationOpenAt)}`
            : "Pendaftaran ditutup"}
        </Button>
      )}
      {competition.guidebookUrl ? (
        <a
          href={competition.guidebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "pill-outline", size: "xl" }), "font-semibold")}
        >
          <BookOpen aria-hidden="true" />
          Lihat guidebook
        </a>
      ) : (
        <p className="text-center text-sm font-normal text-muted-foreground">
          Guidebook belum tersedia.
        </p>
      )}
    </aside>
  );
}

function DetailContent({ competition, now }: { competition: CompetitionDetail; now: number }) {
  const team = formatTeam(competition);
  const requirements = competition.requirements.split("\n").filter((line) => line.trim() !== "");

  const summary = [
    ["Deadline pendaftaran", formatDeadline(competition.deadline)],
    ["Biaya", formatFee(competition.fee)],
    ["Format", `${formatPlace(competition)} · ${team}`],
    ["Total hadiah", competition.prizePool ? formatRupiah(competition.prizePool) : "Tidak disebutkan"],
  ];

  return (
    <>
      <header className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={getStatus(competition, now)} />
          {competition.category && (
            <span className="rounded-full bg-card px-2.5 py-1 text-xs text-brand-700">
              {competition.category.name}
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">
          {competition.title}
        </h1>
        <p className="text-base font-normal text-muted-foreground">
          {competition.organizer} · Tingkat {LEVEL_LABEL[competition.tingkat].toLowerCase()}
        </p>
        {competition.participantCount !== undefined && (
          <p className="text-xs text-muted-foreground">
            {competition.participantCount} peserta di Veteran Achieve
          </p>
        )}
      </header>

      <nav aria-label="Aksi halaman" className="flex flex-wrap items-center gap-2">
        <BackLink />
        {/* Komponen ini baru dirender setelah data dimuat di browser, jadi window tersedia. */}
        <CopyButton
          value={window.location.href}
          variant="pill-outline"
          size="lg"
          copiedLabel="Tautan tersalin"
          className="gap-2 px-4 font-semibold text-primary"
        >
          Bagikan
        </CopyButton>
        <BookmarkButton competitionId={competition.id} title={competition.title} variant="outline" />
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1">
          <dl className="grid gap-2 sm:grid-cols-2">
            {summary.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-brand-100 bg-card p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <Section title="Tentang lomba">
            <p className="text-sm font-normal whitespace-pre-line text-muted-foreground">
              {competition.description}
            </p>
          </Section>

          <Section title="Timeline">
            {competition.timeline.length === 0 ? (
              <p className="text-sm font-normal text-muted-foreground">
                Jadwal tersedia di guidebook penyelenggara.
              </p>
            ) : (
              <ol className="ml-1.5 border-l-2 border-brand-100">
                {competition.timeline.map((step) => (
                  <li key={`${step.label}-${step.date}`} className="relative pb-4 pl-5 last:pb-0">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1 -left-[7px] size-3 rounded-full border-2 border-primary",
                        Date.parse(step.date) <= now ? "bg-primary" : "bg-card",
                      )}
                    />
                    <p className="text-sm font-semibold">{step.label}</p>
                    <p className="text-sm font-normal text-muted-foreground">
                      <time dateTime={step.date}>{formatLongDate(step.date)}</time>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section title="Persyaratan peserta">
            <ul className="list-disc space-y-1 pl-5 text-sm font-normal text-muted-foreground">
              {requirements.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Section>

          <Section title="Hadiah & benefit">
            {competition.prizePool ? (
              <p className="font-display text-2xl font-bold text-primary">
                {formatRupiah(competition.prizePool)}
              </p>
            ) : null}
            {competition.benefits?.length ? (
              <ul className="space-y-2 text-sm font-normal text-muted-foreground">
                {competition.benefits.map((benefit) => (
                  <li key={benefit} className="flex gap-2">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                    {benefit}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-normal text-muted-foreground">
                Rincian hadiah ada di guidebook penyelenggara.
              </p>
            )}
          </Section>

          {competition.branches && competition.branches.length > 0 && (
            <CompetitionBranches branches={competition.branches} />
          )}
        </div>

        <div className="order-1 lg:order-2">
          <ActionPanel competition={competition} now={now} />
        </div>
      </div>
    </>
  );
}

export function CompetitionDetailSkeleton() {
  return (
    <div role="status" className={cn(SHELL, "animate-pulse motion-reduce:animate-none")}>
      <span className="sr-only">Memuat detail lomba…</span>
      <div className="h-12 w-3/4 rounded-lg bg-muted" />
      <div className="h-5 w-1/2 rounded bg-muted" />
      <div className="h-10 w-60 rounded-full bg-muted" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 flex flex-col gap-4 lg:order-1">
          <div className="h-32 rounded-2xl bg-muted" />
          <div className="h-40 rounded-2xl bg-muted" />
          <div className="h-52 rounded-2xl bg-muted" />
        </div>
        <div className="order-1 h-72 rounded-2xl bg-muted lg:order-2" />
      </div>
    </div>
  );
}

export function CompetitionDetailView({ slug }: { slug: string }) {
  const loader = useCallback(() => getCompetitionBySlug(slug), [slug]);
  const { state, retry } = useAsyncData(loader);

  if (state.status === "loading") return <CompetitionDetailSkeleton />;

  if (state.status === "error") {
    return (
      <div className={SHELL}>
        <BackLink />
        <StateCard
          icon={CircleAlert}
          tone="error"
          title="Detail lomba gagal dimuat"
          description="Periksa koneksimu, lalu coba lagi."
        >
          <Button variant="pill-outline" className="px-6" onClick={retry}>
            Coba lagi
          </Button>
        </StateCard>
      </div>
    );
  }

  if (!state.data) {
    return (
      <div className={SHELL}>
        <StateCard
          icon={SearchX}
          title="Lomba tidak ditemukan"
          description="Lomba ini tidak ada atau sudah tidak ditayangkan."
        >
          <BackLink />
        </StateCard>
      </div>
    );
  }

  return (
    // Latar di luar SHELL supaya membentang selebar area konten.
    <div className="relative isolate">
      <PageBackdrop />
      <div className={SHELL}>
        <DetailContent competition={state.data} now={state.loadedAt} />
      </div>
    </div>
  );
}
