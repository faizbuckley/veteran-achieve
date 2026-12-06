/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown, Search, Users } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FooterArt } from "@/components/membership/parts";
import { Dialog } from "@/components/tim/parts";
import { formatRupiah, MENTOR_PRICES } from "@/data/membership";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getLobby, STATUS_LABEL, type LobbyDetail } from "@/lib/lobbies";
import {
  getMentors,
  initials,
  TIER_DESCRIPTION,
  TIER_LABEL,
  type MentorCardData,
  type MentorTier,
} from "@/lib/mentors";
import { cn } from "@/lib/utils";
import { MentorCard, MentorCardSkeleton } from "./MentorCard";
import { BUTTON, CARD } from "./parts";

type Sort = "rating" | "price-asc" | "price-desc" | "guided";

const SORT_LABEL: Record<Sort, string> = {
  rating: "Rating tertinggi",
  "price-asc": "Harga terendah",
  "price-desc": "Harga tertinggi",
  guided: "Paling banyak membimbing",
};

const TIERS: MentorTier[] = ["BUDDY", "ACE", "VETERAN"];
// Harga per tier tetap dari platform (docs/api.md, PATCH /admin/mentors/:id).
const PRICES = MENTOR_PRICES.map((p) => p.price);

const fieldClass =
  "h-12 w-full appearance-none rounded-xl border border-[#eadfe2] bg-white pr-10 pl-4 text-base leading-6 font-normal text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#f43f5e] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20";

export function MentorDirectoryView() {
  const teamId = useSearchParams().get("tim");
  return <Directory key={teamId ?? ""} teamId={teamId} />;
}

function Directory({ teamId }: { teamId: string | null }) {
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<MentorTier | "">("");
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState<Sort>("rating");
  const [slotThisWeek, setSlotThisWeek] = useState(false);
  const [skill, setSkill] = useState<string | null>(null);
  const [forCompetition, setForCompetition] = useState(Boolean(teamId));
  const [guideOpen, setGuideOpen] = useState(false);

  const teamLoader = useCallback(() => (teamId ? getLobby(teamId) : Promise.resolve(null)), [teamId]);
  const team = useAsyncData(teamLoader).state;
  const lobby = team.status === "success" ? team.data : null;
  const kegiatanId = forCompetition ? lobby?.kegiatan.id : undefined;

  // Tier dan lomba disaring server; sisanya disaring di browser.
  const loader = useCallback(
    () => getMentors({ tier: tier || undefined, kegiatanId }),
    [tier, kegiatanId],
  );
  const { state, retry } = useAsyncData(loader);
  const mentors = useMemo(() => (state.status === "success" ? state.data : []), [state]);

  const skills = useMemo(() => topSkills(mentors, skill), [mentors, skill]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.expertise.some((e) => e.toLowerCase().includes(q)),
      )
      .filter((m) => !maxPrice || m.price <= maxPrice)
      .filter((m) => !slotThisWeek || (m.availability === "TERSEDIA" && m.freeThisWeek > 0))
      .filter((m) => !skill || m.expertise.includes(skill))
      .sort(compare(sort));
  }, [mentors, query, maxPrice, slotThisWeek, skill, sort]);

  const filtered = Boolean(query.trim() || tier || maxPrice || slotThisWeek || skill || forCompetition);
  function resetFilters() {
    setQuery("");
    setTier("");
    setMaxPrice(0);
    setSlotThisWeek(false);
    setSkill(null);
    setForCompetition(false);
  }

  const profileHref = (id: string) => `/cari-mentor/${encodeURIComponent(id)}${teamId ? `?tim=${encodeURIComponent(teamId)}` : ""}`;

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">Cari Mentor</h1>
          <p className="text-sm leading-5 font-normal text-[#5c4b50]">
            Temukan mentor terverifikasi dan bandingkan keahlian, biaya, serta slot yang tersedia.
          </p>
        </header>

        {teamId && <TeamContext state={team.status} lobby={lobby} />}

        <section aria-label="Pencarian dan filter mentor" className={`${CARD} flex flex-col gap-3 p-4`}>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,180px)]">
            <label className="relative">
              <span className="sr-only">Cari nama atau keahlian</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama atau keahlian"
                className={fieldClass}
              />
              <Search aria-hidden="true" className="pointer-events-none absolute top-3.5 right-3 size-5 text-[#7d6a70]" />
            </label>
            <Select label="Tier" value={tier} onChange={(v) => setTier(v as MentorTier | "")}>
              <option value="">Semua tier</option>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {TIER_LABEL[t]}
                </option>
              ))}
            </Select>
            <Select label="Harga" value={String(maxPrice)} onChange={(v) => setMaxPrice(Number(v))}>
              <option value="0">Semua harga</option>
              {PRICES.map((price) => (
                <option key={price} value={price}>
                  Sampai {formatRupiah(price)}
                </option>
              ))}
            </Select>
            <Select label="Urutkan" value={sort} onChange={(v) => setSort(v as Sort)}>
              {(Object.keys(SORT_LABEL) as Sort[]).map((key) => (
                <option key={key} value={key}>
                  {SORT_LABEL[key]}
                </option>
              ))}
            </Select>
          </div>
          <div role="group" aria-label="Filter cepat" className="flex flex-wrap gap-2">
            {lobby && (
              <Chip active={forCompetition} onClick={() => setForCompetition((v) => !v)}>
                Bisa membimbing lomba ini
              </Chip>
            )}
            <Chip active={slotThisWeek} onClick={() => setSlotThisWeek((v) => !v)}>
              Ada slot minggu ini
            </Chip>
            {skills.map((name) => (
              <Chip key={name} active={skill === name} onClick={() => setSkill((v) => (v === name ? null : name))}>
                {name}
              </Chip>
            ))}
          </div>
        </section>

        {state.status === "error" ? (
          <section role="alert" className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
            <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Daftar mentor belum bisa dimuat</h2>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">Periksa koneksi, lalu coba lagi.</p>
            <button type="button" onClick={retry} className={BUTTON.primary}>
              Coba lagi
            </button>
          </section>
        ) : (
          <section aria-labelledby="daftar-mentor" aria-busy={state.status === "loading"} className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="daftar-mentor" className="text-2xl leading-8 font-bold tracking-[-0.12px] text-[#1c1316]">
                  Daftar mentor
                </h2>
                <p aria-live="polite" className="text-sm leading-5 font-normal text-[#7d6a70]">
                  {state.status === "loading" ? "Memuat mentor…" : `${shown.length} mentor ditemukan`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="rounded-full px-4 py-2 text-sm font-semibold text-[#9b1b3d] outline-none hover:bg-white/70 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
              >
                Panduan tier
              </button>
            </div>

            {state.status === "loading" ? (
              <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3 motion-reduce:animate-none">
                {Array.from({ length: 6 }, (_, i) => (
                  <MentorCardSkeleton key={i} />
                ))}
              </div>
            ) : shown.length === 0 ? (
              <EmptyState filtered={filtered} onReset={resetFilters} />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((mentor) => (
                  <li key={mentor.id} className="flex">
                    <MentorCard mentor={mentor} href={profileHref(mentor.id)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <FooterArt />
      </div>

      {guideOpen && (
        <Dialog title="Panduan tier mentor" onClose={() => setGuideOpen(false)}>
          <p className="text-sm leading-5 font-normal text-[#5c4b50]">
            Tier ditetapkan admin dari bukti prestasi mentor. Harga satu paket (2 sesi) mengikuti tier.
          </p>
          <ul className="flex flex-col gap-3">
            {TIERS.map((t, i) => (
              <li key={t} className="flex items-start justify-between gap-3 rounded-xl border border-[#eadfe2] p-3">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm leading-5 font-semibold text-[#1c1316]">{TIER_LABEL[t]}</span>
                  <span className="text-xs leading-4 font-medium text-[#5c4b50]">{TIER_DESCRIPTION[t]}</span>
                </span>
                <span className="shrink-0 text-sm leading-5 font-semibold text-[#7a1530]">{formatRupiah(PRICES[i]!)}</span>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  );
}

function TeamContext({ state, lobby }: { state: string; lobby: LobbyDetail | null }) {
  if (state === "loading") {
    return <div aria-hidden="true" className={`${CARD} h-[76px] animate-pulse motion-reduce:animate-none`} />;
  }
  if (!lobby) {
    return (
      <p role="status" className={`${CARD} px-5 py-4 text-sm leading-5 font-normal text-[#5c4b50]`}>
        Tim untuk konteks lomba tidak ditemukan. Kamu tetap bisa memilih mentor tanpa konteks lomba.
      </p>
    );
  }
  const members = lobby.members.slice(0, 4);
  return (
    <section aria-label="Untuk tim" className={`${CARD} flex items-center gap-4 px-4 py-3`}>
      <span aria-hidden="true" className="flex -space-x-1.5">
        {members.map((m) => (
          <span
            key={m.userId}
            className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#fbdde4] text-[10px] font-semibold text-[#7a1530]"
          >
            {initials(m.name)}
          </span>
        ))}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-xs leading-4 font-medium text-[#5c4b50]">Untuk tim</p>
        <p className="truncate text-sm leading-5 font-semibold text-[#1c1316]">
          {lobby.kegiatan.title} · {lobby.teamName}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-xs leading-4 font-medium text-[#5c4b50]">
          <span className="inline-flex items-center gap-1">
            <Check aria-hidden="true" className="size-3.5" />
            Lobby {STATUS_LABEL[lobby.status].toLowerCase()}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users aria-hidden="true" className="size-3.5" />
            {lobby.filledSlots} anggota
          </span>
        </p>
      </div>
    </section>
  );
}

function EmptyState({ filtered, onReset }: { filtered: boolean; onReset: () => void }) {
  return (
    <div className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
      <img alt="" src="/img/mentor/mascot-confused.png" width={111} height={102} />
      <h3 className="font-display text-xl leading-7 font-medium text-[#1c1316]">
        {filtered ? "Belum ada mentor yang cocok" : "Belum ada mentor yang tampil"}
      </h3>
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">
        {filtered
          ? "Coba kurangi filter, atau lihat mentor yang membimbing kategori serupa."
          : "Mentor tampil di sini setelah melengkapi topik, lomba, kuota, dan slot jadwal."}
      </p>
      {filtered && (
        <button type="button" onClick={onReset} className={BUTTON.secondary}>
          Hapus semua filter
        </button>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(fieldClass, "cursor-pointer")}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-3.5 right-3 size-5 text-[#5c4b50]" />
    </label>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-10 rounded-full border px-3 text-sm leading-5 font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40",
        active
          ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]"
          : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#f5b8c6]",
      )}
    >
      {children}
    </button>
  );
}

/** Empat keahlian terbanyak dari mentor yang termuat; pilihan aktif tetap tampil. */
function topSkills(mentors: MentorCardData[], selected: string | null) {
  const count = new Map<string, number>();
  for (const m of mentors) for (const e of m.expertise) count.set(e, (count.get(e) ?? 0) + 1);
  const top = [...count.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([name]) => name);
  return selected && !top.includes(selected) ? [...top, selected] : top;
}

function compare(sort: Sort) {
  return (a: MentorCardData, b: MentorCardData) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "guided") return b.teamsGuided - a.teamsGuided;
    return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
  };
}
