"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { isExternalMentor } from "@/lib/roles";
import { showToast } from "@/components/profile/Toast";
import { Badge, EmptyState, MentorDialog, MentorHeading } from "@/components/mentor-dashboard/parts";
import { reloadMentor } from "@/hooks/useMentorDashboard";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import type { MentorChecklist } from "@/lib/mentor-dashboard";
import { chooseCompetition, formatDay, getCompetitions, releaseCompetition, type PortalCompetition } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { BUTTON, ErrorText, Hint, PortalPage, QueryBoundary } from "./parts";

const SM_SECONDARY =
  "inline-flex min-h-10 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-4 text-sm font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

export function CompetitionsView() {
  return (
    <PortalPage>
      {(mentor) => {
        const incomplete = (Object.keys(mentor.checklist) as (keyof MentorChecklist)[]).some((key) => !mentor.checklist[key]);
        return (
          <>
            <MentorHeading
              title="Lomba yang dibimbing"
              description="Pilih lomba aktif yang kamu kuasai. Tim di lomba itu akan melihatmu sebagai saran mentor."
            />
            {incomplete && (
              <div>
                <Link href="/mentor/lengkapi-profil" className={SM_SECONDARY}>
                  Buka checklist profil
                </Link>
              </div>
            )}
            <Competitions />
          </>
        );
      }}
    </PortalPage>
  );
}

function Competitions() {
  const query = useMentorQuery(getCompetitions);
  const externalMentor = isExternalMentor(useAuth().user);
  return (
    <QueryBoundary query={query}>
      {(items) =>
        items.length === 0 ? (
          <div className="max-w-[520px]">
            <EmptyState
              title="Belum memilih lomba"
              body="Tanpa lomba, kamu belum muncul sebagai saran mentor dan tim belum bisa memintamu."
              action={
                externalMentor ? undefined : (
                  <Link href="/lomba" className={BUTTON.primary}>
                    Lihat lomba aktif
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <List items={items} reload={query.reload} />
        )
      }
    </QueryBoundary>
  );
}

function List({ items, reload }: { items: PortalCompetition[]; reload: () => void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [releasing, setReleasing] = useState<PortalCompetition | null>(null);

  async function choose(item: PortalCompetition) {
    setBusyId(item.id);
    try {
      await chooseCompetition(item.id);
      await reloadMentor();
      reload();
      showToast(`Kamu sekarang membimbing ${item.title}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Lomba belum bisa dipilih.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <section aria-label="Info pendampingan" className="relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#eadfe2] bg-white px-4 py-3 pl-5">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#9b1b3d]" />
        <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5 text-[#1c1316]">
          <p className="font-semibold">Kamu mendampingi tim sampai lomba selesai</p>
          <p>Mentor tidak bisa diganti oleh tim, jadi pilih lomba yang benar-benar sesuai keahlianmu.</p>
        </div>
      </section>

      <ul aria-label="Daftar lomba" className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex flex-col gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:gap-4",
              item.selected ? "border-[#f5b8c6]" : "border-[#eadfe2]",
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-base leading-6 font-semibold text-[#1c1316]">{item.title}</p>
              <p className="text-sm leading-5 text-[#5c4b50]">
                {[
                  item.category,
                  item.deadline ? `berakhir ${formatDay(item.deadline)}` : null,
                  item.selected && item.teams > 0 ? `${item.teams} tim memakai kamu` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {item.selected && item.locked && (
                <p className="text-xs leading-4 font-medium text-[#7d6a70]">Masih ada sesi terkonfirmasi, jadi belum bisa dilepas.</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-4">
              <Badge tone={item.selected ? "brand" : "neutral"}>{item.selected ? "Dibimbing" : "Belum dipilih"}</Badge>
              {item.selected ? (
                <button
                  type="button"
                  disabled={item.locked}
                  title={item.locked ? "Masih ada sesi terkonfirmasi" : undefined}
                  onClick={() => setReleasing(item)}
                  className={cn(BUTTON.ghost, "disabled:pointer-events-none disabled:opacity-50")}
                >
                  Lepas
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void choose(item)}
                  className={cn(BUTTON.secondary, "disabled:pointer-events-none disabled:opacity-50")}
                >
                  {busyId === item.id ? "Menyimpan…" : "Bimbing lomba ini"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Hint>Lomba yang sudah selesai otomatis dilepas. Kamu tidak bisa melepas lomba yang masih punya sesi terkonfirmasi.</Hint>

      {releasing && <ReleaseDialog item={releasing} onClose={() => setReleasing(null)} onDone={reload} />}
    </>
  );
}

function ReleaseDialog({ item, onClose, onDone }: { item: PortalCompetition; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function release() {
    setBusy(true);
    setError(null);
    try {
      await releaseCompetition(item.id);
      await reloadMentor();
      onDone();
      showToast(`${item.title} dilepas dari daftar bimbinganmu.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lomba belum bisa dilepas.");
      setBusy(false);
    }
  }

  return (
    <MentorDialog
      title="Lepas lomba ini?"
      description={`${item.title} tidak lagi menyarankanmu sebagai mentor. Tim yang sudah membeli paketmu tetap bisa melanjutkan sesinya.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void release()}
            className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}
          >
            {busy ? "Memproses…" : "Lepas lomba"}
          </button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}
