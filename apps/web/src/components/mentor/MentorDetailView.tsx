"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FooterArt } from "@/components/membership/parts";
import { Dialog } from "@/components/tim/parts";
import { formatRupiah } from "@/data/membership";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getLobby } from "@/lib/lobbies";
import {
  formatRating,
  formatSlot,
  getMentor,
  TIER_DESCRIPTION,
  TIER_LABEL,
  TOPIC_LABEL,
  type MentorDetail,
} from "@/lib/mentors";
import { cn } from "@/lib/utils";
import {
  BUTTON,
  Breadcrumb,
  CARD,
  EmptyNote,
  MentorAvatar,
  Notice,
  Pill,
  Section,
  SHADOW_FLOAT,
  SHADOW_SOFT,
  TierBadge,
} from "./parts";

const SHELL = "mx-auto flex max-w-[1160px] flex-col gap-5";

export function MentorDetailView({ id }: { id: string }) {
  const teamId = useSearchParams().get("tim");
  const loader = useCallback(() => getMentor(id), [id]);
  const { state, retry } = useAsyncData(loader);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      {state.status === "loading" ? (
        <DetailSkeleton />
      ) : state.status === "error" ? (
        <div className={SHELL}>
          <Breadcrumb items={[{ label: "Cari mentor", href: "/cari-mentor" }, { label: "Profil mentor" }]} />
          <section role="alert" className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
            <h1 className="text-xl leading-7 font-medium text-[#1c1316]">Profil mentor belum bisa dimuat</h1>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">Periksa koneksi, lalu coba lagi.</p>
            <button type="button" onClick={retry} className={BUTTON.primary}>
              Coba lagi
            </button>
          </section>
        </div>
      ) : state.data === null ? (
        <div className={SHELL}>
          <Breadcrumb items={[{ label: "Cari mentor", href: "/cari-mentor" }, { label: "Profil mentor" }]} />
          <section className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
            <h1 className="text-xl leading-7 font-medium text-[#1c1316]">Mentor tidak ditemukan</h1>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">
              Mentor ini tidak ada atau belum tampil di direktori.
            </p>
            <Link href="/cari-mentor" className={BUTTON.secondary}>
              Kembali ke Cari Mentor
            </Link>
          </section>
        </div>
      ) : (
        <Detail mentor={state.data} teamId={teamId} />
      )}
    </div>
  );
}

function Detail({ mentor, teamId }: { mentor: MentorDetail; teamId: string | null }) {
  const [quotaFull, setQuotaFull] = useState(false);
  const teamLoader = useCallback(() => (teamId ? getLobby(teamId).catch(() => null) : Promise.resolve(null)), [teamId]);
  const team = useAsyncData(teamLoader).state;
  const lobby = team.status === "success" ? team.data : null;
  const outsideCompetition = lobby && !mentor.competitions.some((c) => c.id === lobby.kegiatan.id);
  const paused = mentor.availability === "JEDA";
  const checkoutHref = `/cari-mentor/${encodeURIComponent(mentor.id)}/checkout${teamId ? `?tim=${encodeURIComponent(teamId)}` : ""}`;
  const topics = mentor.topics.filter((t) => t.key);

  return (
    <div className={SHELL}>
      <Breadcrumb
        items={[
          { label: "Cari mentor", href: teamId ? `/cari-mentor?tim=${encodeURIComponent(teamId)}` : "/cari-mentor" },
          { label: mentor.name },
        ]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <header className={cn(CARD, SHADOW_SOFT, "flex flex-col gap-5 p-6 sm:flex-row sm:items-center")}>
            <MentorAvatar name={mentor.name} avatarUrl={mentor.avatarUrl} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl leading-8 font-bold tracking-[-0.12px] text-[#1c1316]">{mentor.name}</h1>
                <Pill className="bg-[#fdf0f3] text-[#7a1530]">Terverifikasi admin</Pill>
              </div>
              {mentor.reason && <p className="text-sm leading-5 font-normal text-[#5c4b50]">{mentor.reason}</p>}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <TierBadge tier={mentor.tier} />
                <span className="text-sm leading-5 font-normal text-[#7d6a70]">{TIER_DESCRIPTION[mentor.tier]}</span>
                <span className="text-sm leading-5 font-semibold text-[#1c1316]">
                  {mentor.ratingCount > 0
                    ? `★ ${formatRating(mentor.ratingAvg)} · ${mentor.teamsGuided} tim dibimbing`
                    : `Belum ada ulasan · ${mentor.teamsGuided} tim dibimbing`}
                </span>
              </div>
            </div>
          </header>

          {paused && (
            <Notice title="Mentor sedang jeda">
              Kamu tetap bisa melihat profilnya. Pilih mentor lain untuk timmu sekarang.
            </Notice>
          )}
          {outsideCompetition && (
            <Notice title="Kecocokan dengan lomba">
              Mentor ini tidak mencantumkan {lobby.kegiatan.title}. Kamu tetap bisa memilihnya jika topiknya sesuai
              kebutuhanmu.
            </Notice>
          )}

          <Section title="Tentang">
            {mentor.bio ? (
              <p className="text-sm leading-5 font-normal whitespace-pre-line text-[#5c4b50]">{mentor.bio}</p>
            ) : (
              <EmptyNote>Mentor belum menulis profil singkat.</EmptyNote>
            )}
          </Section>

          {/* Belum dikirim API: pengalaman, portofolio, dan isi ulasan. */}
          <Section title="Pengalaman & prestasi">
            <EmptyNote>Belum ada data pengalaman dan prestasi.</EmptyNote>
          </Section>

          <Section title="Keahlian & lomba yang bersedia dibimbing">
            {mentor.expertise.length > 0 ? (
              <ul aria-label="Keahlian" className="flex flex-wrap gap-2">
                {mentor.expertise.map((skill) => (
                  <li key={skill}>
                    <Pill>{skill}</Pill>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>Belum ada keahlian.</EmptyNote>
            )}
            {mentor.competitions.length > 0 ? (
              <p className="text-sm leading-5 font-normal text-[#5c4b50]">
                {mentor.competitions.map((c) => c.title).join(" · ")}
              </p>
            ) : (
              <EmptyNote>Belum ada lomba yang dicantumkan.</EmptyNote>
            )}
          </Section>

          <Section title="Portofolio">
            <EmptyNote>Belum ada portofolio yang dibagikan.</EmptyNote>
          </Section>

          <Section title="Ulasan tim">
            <EmptyNote>
              {mentor.ratingCount > 0
                ? `Rata-rata ★ ${formatRating(mentor.ratingAvg)} dari ${mentor.ratingCount} ulasan. Isi ulasan belum tersedia.`
                : "Belum ada ulasan."}
            </EmptyNote>
          </Section>
        </div>

        <aside
          aria-label="Ringkasan Sesi Mentoring"
          className={cn(
            "flex flex-col gap-3.5 rounded-2xl border border-[#f5b8c6] bg-white p-6 lg:sticky lg:top-6",
            SHADOW_FLOAT,
          )}
        >
          <p className="text-sm leading-5 font-semibold text-[#9b1b3d]">Sesi Mentoring</p>
          <p className="font-display text-[40px] leading-12 font-bold tracking-[-0.4px] text-[#1c1316]">
            {formatRupiah(mentor.price)}
          </p>
          <p className="text-sm leading-5 font-normal text-[#7d6a70]">per pembeli · tier {TIER_LABEL[mentor.tier]}</p>

          <div className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] p-6">
            <p className="text-base leading-6 font-semibold text-[#1c1316]">Alasan tier dari admin</p>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">
              {mentor.reason ? `${TIER_LABEL[mentor.tier]} · ${mentor.reason}` : "Belum ada alasan dari admin."}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl bg-[#fbf7f7] p-3.5 text-sm leading-5">
            <p className="font-semibold text-[#1c1316]">2 sesi</p>
            <p className="font-normal text-[#5c4b50]">1 · Tahap Ide. Validasi ide, scope, pendekatan</p>
            <p className="font-normal text-[#5c4b50]">2 · Tinjau Sebelum Kirim. Proposal/deck</p>
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">
              Booking dibuka setelah pembayaran terverifikasi, berlaku 30 hari sejak paket aktif.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="text-sm leading-5 font-semibold text-[#5c4b50]">Jadwal terdekat (hanya info)</p>
            {mentor.freeSlots.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {mentor.freeSlots.slice(0, 6).map((slot) => (
                  <li key={slot.id}>
                    <Pill className="bg-[#fdf0f3] text-[#7a1530]">{formatSlot(slot.startsAt, false)}</Pill>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>Tidak ada slot terbuka.</EmptyNote>
            )}
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">
              Slot dipilih di Jadwal Sesi setelah paket aktif.
            </p>
          </div>

          {paused ? (
            <button type="button" disabled className={cn(BUTTON.primary, "w-full cursor-not-allowed bg-[#eadfe2] text-[#7d6a70] hover:translate-y-0 hover:bg-[#eadfe2]")}>
              Pilih mentor ini
            </button>
          ) : mentor.availability === "PENUH" ? (
            <button type="button" onClick={() => setQuotaFull(true)} className={`${BUTTON.primary} w-full`}>
              Pilih mentor ini
            </button>
          ) : (
            <Link href={checkoutHref} className={`${BUTTON.primary} w-full`}>
              Pilih mentor ini
            </Link>
          )}
          <p className="text-xs leading-4 font-medium text-[#7d6a70]">
            {paused
              ? "Tombol nonaktif: mentor sedang jeda."
              : lobby
                ? `Kamu akan diarahkan ke pembayaran. Mentor dipilih untuk ${lobby.teamName}.`
                : "Kamu akan diarahkan ke pembayaran."}
          </p>
        </aside>
      </div>

      <section className={`${CARD} flex flex-col gap-2 p-4`}>
        <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Topik sesi dari mentor</h2>
        {topics.length > 0 ? (
          topics.map((topic, index) => (
            <div key={`${topic.key}-${index}`} className="flex flex-col gap-1">
              <p className="text-base leading-6 font-semibold text-[#1c1316]">{TOPIC_LABEL[topic.key!]}</p>
              {topic.note && <p className="text-sm leading-5 font-normal text-[#5c4b50]">{topic.note}</p>}
            </div>
          ))
        ) : (
          <EmptyNote>Mentor belum memilih topik sesi.</EmptyNote>
        )}
      </section>

      <FooterArt />

      {quotaFull && (
        <Dialog title="Kuota mentor penuh" onClose={() => setQuotaFull(false)}>
          <p className="text-base leading-6 font-normal text-[#5c4b50]">
            Mentor ini sudah mencapai kapasitas minggu ini. Cari mentor sebidang yang membimbing cabang yang sama, atau
            cek slot minggu berikutnya.
          </p>
          <Link href={teamId ? `/cari-mentor?tim=${encodeURIComponent(teamId)}` : "/cari-mentor"} className={`${BUTTON.secondary} self-start`}>
            Lihat mentor lain
          </Link>
        </Dialog>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" className={cn(SHELL, "animate-pulse motion-reduce:animate-none")}>
      <span className="sr-only">Memuat profil mentor…</span>
      <div className="h-5 w-48 rounded bg-muted" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <div className="h-36 rounded-2xl bg-muted" />
          <div className="h-28 rounded-2xl bg-muted" />
          <div className="h-40 rounded-2xl bg-muted" />
        </div>
        <div className="h-96 rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
