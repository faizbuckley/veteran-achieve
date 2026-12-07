/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import { academicLine, initials } from "@/lib/profile-format";
import type { ProfileBase } from "@/lib/profile";

export const PAGE_TITLE = "text-3xl font-bold tracking-tight md:text-[40px] md:leading-12";

export const HEADER_CARD =
  "flex flex-col gap-6 rounded-2xl border border-brand-100 p-6 shadow-[0_10px_24px_rgba(176,18,63,0.08),0_28px_56px_rgba(176,18,63,0.1)] sm:flex-row sm:items-center";

interface ProfileHeaderProps {
  profile: ProfileBase;
  planName?: string;
  /** Tombol di sisi kanan. */
  actions?: ReactNode;
}

export function ProfileHeader({ profile, planName, actions }: ProfileHeaderProps) {
  const role = profile.skillProfile?.mainRole;
  const academic = academicLine(profile);

  return (
    <div className={HEADER_CARD}>
      <div className="flex size-22 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-brand-200 bg-brand-100">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display text-[40px] font-bold text-brand-700">
            {initials(profile.name)}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className={`${PAGE_TITLE} min-w-0 break-words`}>{profile.name}</h2>
          {planName && (
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
              {planName}
            </span>
          )}
        </div>
        {academic && <p className="text-sm font-normal text-muted-foreground">{academic}</p>}
        <p className="flex flex-wrap items-center gap-2 text-sm font-normal text-muted-foreground">
          Role utama
          <span
            className={
              role
                ? "rounded-full bg-brand-100 px-2.5 py-1 text-xs font-medium text-brand-700"
                : "rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900"
            }
          >
            {role || "Belum diisi"}
          </span>
        </p>
      </div>

      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
