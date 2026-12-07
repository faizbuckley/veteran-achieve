/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import {
  AchievementsCard,
  DocumentsCard,
  HistoryCard,
  ProfileColumns,
  ProfilePanel,
  ProjectsCard,
  SkillsCard,
} from "@/components/profile/ProfileSections";
import { ProfileLoadError, ProfileShell, ProfileSkeleton } from "@/components/profile/ProfileStates";
import { showToast } from "@/components/profile/Toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getMyProfile, type Me } from "@/lib/profile";
import { profileCompleteness } from "@/lib/profile-format";
import { cn } from "@/lib/utils";

const ACTION = "px-6 text-base font-semibold";

function ProfileActions({ me }: { me: Me }) {
  async function share() {
    const url = `${window.location.origin}/profil/${me.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Profil ${me.name}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast("Tautan profil disalin.");
    } catch (error) {
      // Menutup lembar bagikan bukan kegagalan.
      if (error instanceof DOMException && error.name === "AbortError") return;
      showToast(`Gagal menyalin. Tautanmu: ${url}`);
    }
  }

  return (
    <>
      <Button variant="pill-outline" size="xl" className={ACTION} onClick={share}>
        Bagikan profil
      </Button>
      <Link href="/profil/edit" className={cn(buttonVariants({ variant: "pill", size: "xl" }), ACTION)}>
        Edit profil
      </Link>
    </>
  );
}

function RoleReminder() {
  return (
    <section className="flex flex-col items-start gap-2 rounded-xl border border-l-4 border-brand-100 border-l-amber-400 bg-card p-6">
      <img alt="" src="/img/profil/eve-melambai.png" width={56} height={56} />
      <h2 className="text-xl font-medium">Lengkapi role utama dulu</h2>
      <p className="text-sm font-normal text-muted-foreground">
        Role utama wajib diisi sebelum kamu bisa membuat atau bergabung ke lobby.
      </p>
      <Link
        href="/profil/edit"
        className={cn(buttonVariants({ variant: "pill-outline", size: "lg" }), "px-4 font-semibold")}
      >
        Lengkapi sekarang
      </Link>
    </section>
  );
}

function CompletenessCard({ me }: { me: Me }) {
  const { percent, missing } = profileCompleteness(me);
  const list = new Intl.ListFormat("id-ID", { type: "conjunction" }).format(missing.slice(0, 3));

  return (
    <ProfilePanel title="Kelengkapan profil">
      <div
        role="progressbar"
        aria-label="Kelengkapan profil"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="-mt-1 h-2 overflow-hidden rounded-full bg-brand-50"
      >
        <div className="h-full rounded-full bg-brand-400" style={{ width: `${percent}%` }} />
      </div>
      <p className="-mt-2 text-sm font-normal text-muted-foreground">
        {percent}% · {missing.length === 0 ? "profilmu sudah lengkap" : `tambahkan ${list}`}
      </p>
    </ProfilePanel>
  );
}

function AccountCard({ me }: { me: Me }) {
  return (
    <ProfilePanel title="Akun">
      <div className="-mt-2 flex flex-col gap-2 text-sm font-normal">
        <p className="break-all">{me.email}</p>
        <p className="text-muted-foreground">
          Masuk dengan Google{me.campus ? " · email kampus terverifikasi" : ""}
        </p>
        {!me.roles.includes("MENTOR") && (
          <Link
            href="/apply-mentor"
            className="border-t border-brand-100 pt-2 font-semibold text-brand-700 hover:underline"
          >
            Ingin membimbing tim? Daftar jadi mentor
          </Link>
        )}
      </div>
    </ProfilePanel>
  );
}

function RoleCard({ me }: { me: Me }) {
  const isMentor = me.roles.includes("MENTOR");
  return (
    <section className="flex flex-col items-start gap-4 rounded-2xl border border-brand-100 p-6">
      <h2 className="text-xl font-medium">Peran akun</h2>
      <p className="text-base font-normal text-muted-foreground">
        Mahasiswa yang disetujui menjadi mentor tetap menggunakan akun yang sama dan bisa berpindah
        peran.
      </p>
      {isMentor ? (
        <p className="text-sm font-semibold text-brand-700">Akunmu sudah terdaftar sebagai mentor.</p>
      ) : (
        <Link
          href="/apply-mentor"
          className={cn(buttonVariants({ variant: "pill", size: "lg" }), "px-4 font-semibold")}
        >
          Apply as mentor
        </Link>
      )}
    </section>
  );
}

export function ProfileView() {
  const { state, retry } = useAsyncData(getMyProfile);

  return (
    <ProfileShell title="Profil saya">
      {state.status === "loading" && <ProfileSkeleton />}
      {state.status === "error" && <ProfileLoadError onRetry={retry} />}
      {state.status === "success" && (
        <>
          <ProfileHeader
            profile={state.data.me}
            planName={state.data.me.plan?.name}
            actions={<ProfileActions me={state.data.me} />}
          />
          <ProfileColumns
            main={
              <>
                {!state.data.me.skillProfile?.mainRole && <RoleReminder />}
                <SkillsCard skill={state.data.me.skillProfile} />
                <AchievementsCard
                  achievements={state.data.achievements}
                  pendingResults={state.data.pendingResults}
                />
                <ProjectsCard skill={state.data.me.skillProfile} />
                <HistoryCard skill={state.data.me.skillProfile} />
              </>
            }
            side={
              <>
                <DocumentsCard
                  skill={state.data.me.skillProfile}
                  emptyText="Tambahkan tautan portofolio atau sertifikat."
                />
                <CompletenessCard me={state.data.me} />
                <AccountCard me={state.data.me} />
              </>
            }
          />
          <RoleCard me={state.data.me} />
        </>
      )}
    </ProfileShell>
  );
}
