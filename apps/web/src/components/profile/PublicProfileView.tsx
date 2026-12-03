"use client";

import { useCallback } from "react";
import { CircleHelp, SearchX } from "lucide-react";
import { StateCard } from "@/components/lomba/StateCard";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import {
  AchievementsCard,
  DocumentsCard,
  HistoryCard,
  ProfileColumns,
  ProjectsCard,
  SkillsCard,
} from "@/components/profile/ProfileSections";
import { ProfileLoadError, ProfileShell, ProfileSkeleton } from "@/components/profile/ProfileStates";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getPublicProfile } from "@/lib/profile";

export function PublicProfileView({ id }: { id: string }) {
  const load = useCallback(() => getPublicProfile(id), [id]);
  const { state, retry } = useAsyncData(load);

  return (
    <ProfileShell title="Profil">
      {state.status === "loading" && <ProfileSkeleton />}
      {state.status === "error" && <ProfileLoadError onRetry={retry} />}
      {state.status === "success" && !state.data && (
        <StateCard
          icon={SearchX}
          title="Pengguna tidak ditemukan"
          description="Akun ini mungkin sudah dihapus atau tautannya salah."
        />
      )}
      {state.status === "success" && state.data && (
        <>
          <ProfileHeader profile={state.data} />
          <ProfileColumns
            main={
              <>
                <SkillsCard skill={state.data.skillProfile} />
                <AchievementsCard achievements={state.data.achievements ?? []} />
                <ProjectsCard skill={state.data.skillProfile} />
                <HistoryCard skill={state.data.skillProfile} />
              </>
            }
            side={
              <>
                <DocumentsCard skill={state.data.skillProfile} emptyText="Belum ada dokumen." />
                <div className="flex gap-3 rounded-xl border border-l-4 border-brand-100 border-l-brand-700 bg-card p-4">
                  <CircleHelp aria-hidden="true" className="size-5 shrink-0 text-brand-700" />
                  <div className="text-sm">
                    <p className="font-semibold">Kontak dibagikan lewat lobby</p>
                    <p className="font-normal text-muted-foreground">
                      Email hanya terlihat oleh anggota lobby yang sama.
                    </p>
                  </div>
                </div>
              </>
            }
          />
        </>
      )}
    </ProfileShell>
  );
}
