"use client";

import { useState } from "react";
import Link from "next/link";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FormingTeams } from "@/components/lomba-saya/FormingTeams";
import { NextBanner } from "@/components/lomba-saya/NextBanner";
import { ProgressCard } from "@/components/lomba-saya/ProgressCard";
import { ReportDialog } from "@/components/lomba-saya/ReportDialog";
import { ReportsDialog } from "@/components/lomba-saya/ReportsDialog";
import { SeminarState } from "@/components/seminar/SeminarState";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  loadMyCompetitions,
  nextEvent,
  progressOf,
  type CompetitionWithTeam,
} from "@/lib/my-competitions";
import { cn } from "@/lib/utils";

type Tab = "BERJALAN" | "SELESAI" | "VERIFIKASI";

const TAB_LABEL: Record<Tab, string> = {
  BERJALAN: "Berjalan",
  SELESAI: "Selesai",
  VERIFIKASI: "Menunggu verifikasi",
};

const EMPTY: Record<Tab, { title: string; description: string }> = {
  BERJALAN: {
    title: "Belum ada lomba berjalan",
    description: "Saat timmu mulai mengikuti lomba, progresnya akan tampil di sini.",
  },
  SELESAI: {
    title: "Belum ada lomba selesai",
    description: "Lomba pindah ke sini setelah tanggal pengumumannya lewat.",
  },
  VERIFIKASI: {
    title: "Tidak ada yang menunggu verifikasi",
    description: "Laporan hasil akhir yang sedang diperiksa admin tampil di sini.",
  },
};

interface OpenDialog {
  type: "register" | "result" | "reports";
  competition: CompetitionWithTeam;
}

function ExploreLink() {
  return (
    <Link href="/lomba" className={cn(buttonVariants({ variant: "pill", size: "xl" }), "px-6 text-base font-semibold")}>
      Jelajahi lomba
    </Link>
  );
}

export function MyCompetitionsView() {
  const { state, retry } = useAsyncData(loadMyCompetitions);
  const [tab, setTab] = useState<Tab>("BERJALAN");
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  const data = state.status === "success" ? state.data : null;
  const competitions = data?.competitions ?? [];
  const awaiting = competitions.filter((c) => progressOf(c).awaitingReview);
  // Tab ketiga hanya muncul bila ada isinya.
  const tabs: Tab[] = awaiting.length > 0 ? ["BERJALAN", "SELESAI", "VERIFIKASI"] : ["BERJALAN", "SELESAI"];
  const activeTab = tabs.includes(tab) ? tab : "BERJALAN";
  const shown = activeTab === "VERIFIKASI" ? awaiting : competitions.filter((c) => c.tab === activeTab);
  const upcoming = state.status === "success" ? nextEvent(competitions, state.loadedAt) : null;
  const forming = data?.forming ?? [];
  const nothing = data !== null && competitions.length === 0 && data.forming?.length === 0;

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Lomba Saya</h1>
          <p className="text-sm font-normal text-muted-foreground">
            Pantau perjalanan lomba dan laporkan hasil untuk timmu.
          </p>
        </header>

        {state.status === "loading" && (
          <div role="status" className="flex flex-col gap-4 rounded-2xl border border-brand-100 p-6">
            <p className="text-base font-normal">Memuat lomba saya</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex animate-pulse flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-4 motion-reduce:animate-none"
                >
                  <div className="h-3 w-1/3 rounded-full bg-brand-50" />
                  <div className="h-3 w-4/5 rounded-full bg-brand-50" />
                  <div className="h-3 w-2/3 rounded-full bg-brand-50" />
                  <div className="h-6 w-1/4 rounded-full bg-brand-50" />
                </div>
              ))}
            </div>
          </div>
        )}

        {state.status === "error" && (
          <SeminarState
            error
            mascot="sad"
            title="Gagal memuat lomba saya"
            description="Terjadi kendala saat mengambil data. Coba lagi untuk memuat daftar."
            action={
              <Button variant="pill" size="xl" className="px-6 text-base font-semibold" onClick={retry}>
                Coba lagi
              </Button>
            }
          />
        )}

        {nothing && <SeminarState mascot="rest" {...EMPTY.BERJALAN} action={<ExploreLink />} />}

        {data && !nothing && (
          <>
            {upcoming && state.status === "success" && (
              <NextBanner event={upcoming} now={state.loadedAt} />
            )}

            <div role="group" aria-label="Status lomba" className="flex flex-wrap gap-2">
              {tabs.map((value) => (
                <Button
                  key={value}
                  variant={activeTab === value ? "pill" : "pill-outline"}
                  size="xl"
                  aria-pressed={activeTab === value}
                  className="px-6 text-base font-semibold"
                  onClick={() => setTab(value)}
                >
                  {TAB_LABEL[value]}
                </Button>
              ))}
            </div>

            {shown.length === 0 ? (
              <SeminarState mascot="rest" {...EMPTY[activeTab]} action={<ExploreLink />} />
            ) : (
              <ul className="flex flex-col gap-4">
                {shown.map((competition) => (
                  <li key={competition.lobby.id}>
                    <ProgressCard
                      competition={competition}
                      onRegister={() => setDialog({ type: "register", competition })}
                      onReportResult={() => setDialog({ type: "result", competition })}
                      onViewReports={() => setDialog({ type: "reports", competition })}
                    />
                  </li>
                ))}
              </ul>
            )}

            {data.forming === null ? (
              <p className="text-sm font-normal text-muted-foreground">
                Daftar tim yang belum terkunci tidak bisa dimuat.
              </p>
            ) : (
              forming.length > 0 && <FormingTeams lobbies={forming} />
            )}
          </>
        )}
      </div>

      {/* Di luar blok status supaya tetap terbuka selagi daftar dimuat ulang. */}
      {dialog?.type === "reports" && <ReportsDialog competition={dialog.competition} onClose={close} />}
      {(dialog?.type === "register" || dialog?.type === "result") && (
        <ReportDialog competition={dialog.competition} mode={dialog.type} onClose={close} onSent={retry} />
      )}
    </div>
  );
}
