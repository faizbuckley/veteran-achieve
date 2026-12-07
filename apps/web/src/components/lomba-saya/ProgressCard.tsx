"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { progressOf, type CompetitionWithTeam } from "@/lib/my-competitions";
import { cn } from "@/lib/utils";

const ACTION = "px-6 text-base font-semibold";

function Team({ competition }: { competition: CompetitionWithTeam }) {
  const { team } = competition;
  if (!team) {
    return <p className="text-sm font-normal text-muted-foreground">Daftar anggota belum bisa dimuat.</p>;
  }
  return (
    <ul aria-label={`Anggota ${competition.lobby.teamName}`} className="flex flex-wrap gap-2">
      {team.members.map((member) => (
        <li
          key={member.userId}
          className="flex max-w-full min-w-0 items-center gap-2 rounded-3xl border border-brand-100 py-1 pr-3 pl-1 text-sm"
        >
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
          >
            {member.name.charAt(0).toUpperCase()}
          </span>
          {/* Ditumpuk di layar sempit supaya nama tidak terpotong. */}
          <span className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-2">
            <Link href={`/profil/${member.userId}`} className="font-semibold break-words hover:underline">
              {member.name}
            </Link>
            <span className="text-xs font-normal text-muted-foreground">
              {[member.isHost ? "Ketua" : "Anggota", member.role].filter(Boolean).join(" · ")}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

interface ProgressCardProps {
  competition: CompetitionWithTeam;
  onRegister: () => void;
  onReportResult: () => void;
  onViewReports: () => void;
}

export function ProgressCard({
  competition,
  onRegister,
  onReportResult,
  onViewReports,
}: ProgressCardProps) {
  const { lobby, kegiatan, tab, team, reports } = competition;
  const progress = progressOf(competition);
  const running = tab === "BERJALAN";

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-2xl font-bold break-words">{kegiatan.title}</h3>
          <p className="text-sm font-normal text-muted-foreground">
            {lobby.teamName}
            {team?.me && ` · Kamu ${team.me.isHost ? "ketua" : "anggota"} tim`}
          </p>
        </div>
        <span className="rounded-2xl bg-brand-50 px-3 py-1.5 text-xs font-medium text-primary">
          {progress.badge}
        </span>
      </div>

      <Team competition={competition} />

      <ol className="grid grid-cols-2 gap-4 py-2 sm:grid-cols-4">
        {progress.stages.map((stage, i) => (
          <li key={stage.label} className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              {i + 1}. {stage.label}
            </span>
            <span className="text-base font-semibold break-words">{stage.value}</span>
          </li>
        ))}
      </ol>

      {progress.rejection && (
        <p className="rounded-lg bg-red-50 p-3 text-sm font-normal text-destructive">
          Laporan hasil ditolak admin: {progress.rejection}. Tim bisa mengirim ulang.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {running && progress.canRegister && (
          <Button variant="pill" size="xl" className={ACTION} onClick={onRegister}>
            Tandai sudah daftar
          </Button>
        )}
        {progress.canReportResult && (
          <Button variant="pill-outline" size="xl" className={ACTION} onClick={onReportResult}>
            Lapor hasil
          </Button>
        )}
        {reports.length > 0 && (
          <Button variant="pill-outline" size="xl" className={ACTION} onClick={onViewReports}>
            Lihat laporan
          </Button>
        )}
        <Link
          href={`/cari-tim/${lobby.id}`}
          className={cn(buttonVariants({ variant: "pill-outline", size: "xl" }), ACTION)}
        >
          Lihat Lobby Saya
        </Link>
      </div>
    </article>
  );
}
