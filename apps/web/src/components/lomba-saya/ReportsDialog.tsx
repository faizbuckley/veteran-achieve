import { Dialog } from "@/components/tim/parts";
import { formatLongDate } from "@/lib/competition-format";
import { reportFileUrl, type TeamReport } from "@/lib/lobbies";
import { RANK_LABEL } from "@/lib/profile-format";
import type { CompetitionWithTeam } from "@/lib/my-competitions";

const STATUS: Record<TeamReport["status"], string> = {
  PENDING: "Menunggu verifikasi",
  APPROVED: "Tercatat",
  REJECTED: "Ditolak",
};

function title(report: TeamReport): string {
  if (report.kind === "REGISTERED") return "Bukti pendaftaran";
  if (report.kind === "STAGE") return `Lolos ${report.stageName ?? "tahap"}`;
  return `Hasil akhir · ${report.rank ? RANK_LABEL[report.rank] : "-"}`;
}

export function ReportsDialog({
  competition,
  onClose,
}: {
  competition: CompetitionWithTeam;
  onClose: () => void;
}) {
  return (
    <Dialog title="Laporan tim" onClose={onClose}>
      <p className="text-sm font-semibold text-brand-700">
        {competition.kegiatan.title} · {competition.lobby.teamName}
      </p>
      <ul className="divide-y divide-brand-100">
        {competition.reports.map((report) => (
          <li key={report.id} className="flex items-start gap-3 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{title(report)}</p>
              <p className="font-normal text-muted-foreground">
                {STATUS[report.status]} · {formatLongDate(report.createdAt)}
              </p>
              {report.reviewNote && (
                <p className="font-normal text-destructive">Catatan admin: {report.reviewNote}</p>
              )}
            </div>
            {report.hasFile && (
              <a
                href={reportFileUrl(report.id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Buka berkas ${title(report)}`}
                className="shrink-0 font-semibold text-brand-700 hover:underline"
              >
                Lihat
              </a>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
