import type { ReactNode } from "react";
import Link from "next/link";
import { Panel } from "@/components/dashboard/Panel";
import { RANK_LABEL, displayUrl, entryList, safeUrl } from "@/lib/profile-format";
import type { Achievement, SkillProfile } from "@/lib/profile";
import { formatLongDate } from "@/lib/competition-format";
import { cn } from "@/lib/utils";

/** Kartu putih halaman profil: Panel dashboard dengan jarak yang lebih lega. */
export function ProfilePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel title={title} className="gap-4 p-6">
      {children}
    </Panel>
  );
}

const Muted = ({ children }: { children: ReactNode }) => (
  <p className="text-sm font-normal text-muted-foreground">{children}</p>
);

function Chips({ label, items, highlighted }: { label: string; items: string[]; highlighted?: boolean }) {
  if (items.length === 0) return null;
  return (
    <>
      <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li
            key={item}
            className={cn(
              "flex min-h-10 items-center rounded-full border px-3 text-sm font-semibold break-all",
              highlighted
                ? "border-brand-600 bg-brand-50 text-brand-700"
                : "border-brand-100 bg-card text-muted-foreground",
            )}
          >
            {item}
          </li>
        ))}
      </ul>
    </>
  );
}

export function SkillsCard({ skill }: { skill: SkillProfile | null }) {
  const skills = skill?.skills ?? [];
  const specialties = skill?.specialties ?? [];
  const interests = skill?.interests ?? [];
  const empty = skills.length + specialties.length + interests.length === 0;

  return (
    <ProfilePanel title="Keahlian & minat">
      {empty ? (
        <Muted>Belum ada keahlian. Tambahkan supaya host lobby bisa menemukanmu.</Muted>
      ) : (
        <>
          <Chips label="Keahlian" items={skills} highlighted />
          <Chips label="Spesialisasi" items={specialties} />
          <Chips label="Minat lomba" items={interests} />
        </>
      )}
    </ProfilePanel>
  );
}

interface AchievementsCardProps {
  /** `null` bila gagal dimuat. */
  achievements: Achievement[] | null;
  pendingResults?: number;
}

export function AchievementsCard({ achievements, pendingResults = 0 }: AchievementsCardProps) {
  return (
    <ProfilePanel title="Prestasi terverifikasi">
      <div className="-mt-3">
        <Muted>Hanya hasil lomba yang sudah diverifikasi admin yang tampil di sini.</Muted>
      </div>

      {achievements === null ? (
        <Muted>Prestasi belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</Muted>
      ) : achievements.length === 0 ? (
        <Muted>Belum ada prestasi terverifikasi.</Muted>
      ) : (
        <ul className="divide-y divide-brand-100">
          {achievements.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">
                  {item.rank ? `${RANK_LABEL[item.rank] ?? item.rank} · ` : ""}
                  {item.kegiatan.title}
                </p>
                {item.approvedAt && <Muted>Diverifikasi {formatLongDate(item.approvedAt)}</Muted>}
              </div>
              <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                Terverifikasi
              </span>
            </li>
          ))}
        </ul>
      )}

      {pendingResults > 0 && (
        <Link href="/lomba-saya" className="text-sm font-normal text-brand-700 hover:underline">
          {pendingResults} hasil lomba sedang menunggu verifikasi · lihat di Lomba Saya
        </Link>
      )}
    </ProfilePanel>
  );
}

export function ProjectsCard({ skill }: { skill: SkillProfile | null }) {
  const projects = entryList(skill?.projects);

  return (
    <ProfilePanel title="Proyek">
      {projects.length === 0 ? (
        <Muted>Belum ada proyek.</Muted>
      ) : (
        <ul>
          {projects.map((project, i) => {
            const url = safeUrl(project.url);
            return (
              <li key={`${project.title}-${i}`} className="py-3 text-sm">
                <p className="font-semibold break-words">{project.title}</p>
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-normal break-all text-muted-foreground hover:underline"
                  >
                    {displayUrl(url)}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </ProfilePanel>
  );
}

/** Riwayat lomba yang ditulis sendiri; hanya tampil bila diisi. */
export function HistoryCard({ skill }: { skill: SkillProfile | null }) {
  if (!skill?.history) return null;
  return (
    <ProfilePanel title="Riwayat lomba">
      <p className="text-sm font-normal break-words whitespace-pre-line text-muted-foreground">
        {skill.history}
      </p>
    </ProfilePanel>
  );
}

export function DocumentsCard({ skill, emptyText }: { skill: SkillProfile | null; emptyText: string }) {
  const portfolio = safeUrl(skill?.portfolio);
  const documents = [
    ...(portfolio ? [{ title: "Portofolio", url: portfolio }] : []),
    ...entryList(skill?.certificates).map((item) => ({ title: item.title, url: safeUrl(item.url) })),
  ];

  return (
    <ProfilePanel title="Dokumen & tautan">
      {documents.length === 0 ? (
        <Muted>{emptyText}</Muted>
      ) : (
        <ul>
          {documents.map((item, i) => (
            <li key={`${item.title}-${i}`} className="flex items-center gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{item.title}</p>
                <p className="truncate font-normal text-muted-foreground">
                  {item.url ? displayUrl(item.url) : "Tanpa tautan"}
                </p>
              </div>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Lihat ${item.title}`}
                  className="shrink-0 font-semibold text-brand-700 hover:underline"
                >
                  Lihat
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </ProfilePanel>
  );
}

/** Susunan dua kolom: isi utama di kiri, ringkasan di kanan (menumpuk di layar sempit). */
export function ProfileColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">{main}</div>
      <div className="flex min-w-0 flex-col gap-6">{side}</div>
    </div>
  );
}
