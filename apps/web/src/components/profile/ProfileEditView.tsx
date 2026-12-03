"use client";

import { ProfileForm } from "@/components/profile/form/ProfileForm";
import { ProfileLoadError, ProfileShell, ProfileSkeleton } from "@/components/profile/ProfileStates";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getFaculties, getMe } from "@/lib/profile";

const loadEditData = () => Promise.all([getMe(), getFaculties()]);

export function ProfileEditView() {
  const { state, retry } = useAsyncData(loadEditData);

  return (
    <ProfileShell
      title="Edit profil"
      description="Profilmu dipakai host lobby untuk menilai kecocokan tim. Kolom bertanda * wajib."
    >
      {state.status === "loading" && <ProfileSkeleton />}
      {state.status === "error" && <ProfileLoadError onRetry={retry} />}
      {state.status === "success" && (
        // key: form disetel ulang saat data dimuat ulang (kembali ke halaman ini).
        <ProfileForm key={state.loadedAt} me={state.data[0]} faculties={state.data[1]} />
      )}
    </ProfileShell>
  );
}
