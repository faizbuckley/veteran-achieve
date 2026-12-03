"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useState } from "react";
import { ChevronDown, ChevronUp, CircleAlert, Search, SearchX, Trophy } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { fieldClass, SlotMeter, TeamIcon } from "@/components/tim/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getMainRole, getMyLobbies, getOpenLobbies, type LobbyCardData } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

// Selebihnya diringkas jadi "+N" menuju /cari-tim/saya.
const MAX_LABELS = 2;

const sameRole = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const unique = (list: string[]) => [...new Set(list)].sort((a, b) => a.localeCompare(b, "id"));

export function TeamList() {
  const loader = useCallback(async () => {
    // Data pelengkap boleh gagal tanpa menggagalkan daftar.
    const [lobbies, mainRole, mine] = await Promise.all([
      getOpenLobbies(),
      getMainRole().catch(() => null),
      getMyLobbies().catch(() => []),
    ]);
    return { lobbies, mainRole, mine };
  }, []);
  const { state, retry } = useAsyncData(loader);

  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [event, setEvent] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  const data = state.status === "success" ? state.data : null;
  const all = data?.lobbies ?? [];
  const needle = query.trim().toLowerCase();
  const results = all.filter(
    (lobby) =>
      (!needle ||
        lobby.teamName.toLowerCase().includes(needle) ||
        lobby.kegiatan.title.toLowerCase().includes(needle)) &&
      (!role || lobby.openRoles.some((r) => sameRole(r, role))) &&
      (!event || lobby.kegiatan.title === event),
  );
  const narrowed = needle !== "" || role !== "" || event !== "";

  const mainRole = data?.mainRole;
  const matching = mainRole
    ? all.filter((lobby) => lobby.openRoles.some((r) => sameRole(r, mainRole)))
    : [];

  function reset() {
    setQuery("");
    setRole("");
    setEvent("");
  }

  const Chevron = filterOpen ? ChevronUp : ChevronDown;
  const groups = [
    { label: "Role yang dicari", options: unique(all.flatMap((l) => l.openRoles)), value: role, set: setRole },
    { label: "Lomba", options: unique(all.map((l) => l.kegiatan.title)), value: event, set: setEvent },
  ];

  return (
    <div className="relative isolate">
      {narrowed && <PageBackdrop />}
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Cari Tim</h1>
            <p className="text-sm font-normal text-muted-foreground">
              Temukan tim yang masih membuka slot untuk lomba pilihanmu.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data?.mine.slice(0, MAX_LABELS).map((lobby) => (
              <Link
                key={lobby.id}
                href={`/cari-tim/${lobby.id}`}
                className={cn(buttonVariants({ variant: "pill-outline" }), "px-6 font-semibold")}
              >
                {data.mine.length > 1 ? lobby.teamName : "Lobby Saya"}
              </Link>
            ))}
            {data && data.mine.length > MAX_LABELS && (
              <Link
                href="/cari-tim/saya"
                aria-label={`Lihat semua tim saya, ${data.mine.length - MAX_LABELS} tim lainnya`}
                title="Lihat semua tim saya"
                className={cn(buttonVariants({ variant: "pill-outline" }), "w-11 px-0 font-semibold")}
              >
                +{data.mine.length - MAX_LABELS}
              </Link>
            )}
            <Link href="/cari-tim/buat" className={cn(buttonVariants({ variant: "pill" }), "px-6 font-semibold")}>
              Buat Lobby
            </Link>
          </div>
        </header>

        {!narrowed && mainRole && matching.length > 0 && (
          <section className="flex items-center gap-6 overflow-hidden rounded-3xl bg-linear-to-r from-[#e8305f] to-[#f28b6b] p-6 text-white">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <p className="text-[13px] font-medium text-orange-200">Lobby butuh kamu</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-[28px]">
                {matching.length} tim mencari {mainRole}
              </h2>
              <p className="text-sm font-normal text-white/80">
                Sesuai role utamamu · {matching[0].kegiatan.title}
              </p>
              <Button
                variant="pill"
                className="bg-white px-6 font-semibold text-primary hover:bg-brand-50"
                // Tulisan role mengikuti lobby supaya tombol filter ikut tersorot.
                onClick={() => setRole(matching[0].openRoles.find((r) => sameRole(r, mainRole))!)}
              >
                Lihat lobby
              </Button>
            </div>
            <img src="/img/Melambai.png" alt="" className="hidden size-[160px] shrink-0 object-contain md:block" />
          </section>
        )}

        <div className="flex flex-col items-start gap-2 rounded-2xl border border-brand-100 bg-card/60 p-4">
          <div className="relative w-full">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama tim atau lomba"
              aria-label="Cari nama tim atau lomba"
              className={cn(fieldClass, "rounded-full pl-12")}
            />
          </div>
          <Button
            variant="secondary"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((v) => !v)}
            className="gap-2 px-3 font-semibold"
          >
            <Chevron aria-hidden="true" />
            {filterOpen ? "Tutup filter" : "Filter lobby"}
          </Button>
          {filterOpen &&
            groups.map((group) => (
              <fieldset key={group.label}>
                <legend className="mb-1.5 text-sm font-semibold">{group.label}</legend>
                <div className="flex flex-wrap gap-1.5">
                  {group.options.map((option) => (
                    <Button
                      key={option}
                      variant={group.value === option ? "pill" : "pill-muted"}
                      size="lg"
                      aria-pressed={group.value === option}
                      onClick={() => group.set(group.value === option ? "" : option)}
                      className="px-3"
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              </fieldset>
            ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold tracking-tight">Lobby terbuka</h2>
          <p className="text-sm text-muted-foreground">Tim yang masih membuka slot</p>
          {narrowed && (
            <Button variant="pill-outline" className="px-6 font-semibold" onClick={reset}>
              Reset filter
            </Button>
          )}
        </div>

        {state.status === "loading" && (
          <div role="status" className="flex animate-pulse flex-col gap-3.5 motion-reduce:animate-none">
            <span className="sr-only">Memuat lobby…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-muted" />
            ))}
          </div>
        )}

        {state.status === "error" && (
          <StateCard
            icon={CircleAlert}
            tone="error"
            title="Daftar lobby gagal dimuat"
            description="Periksa koneksimu, lalu coba lagi."
          >
            <Button variant="pill-outline" className="px-6" onClick={retry}>
              Coba lagi
            </Button>
          </StateCard>
        )}

        {state.status === "success" &&
          (results.length === 0 ? (
            <StateCard
              icon={SearchX}
              title={narrowed ? "Tidak ada lobby yang cocok" : "Belum ada lobby terbuka"}
              description={narrowed ? "Coba ubah kata kunci atau filter." : "Buat lobby pertama untuk lomba pilihanmu."}
            />
          ) : (
            <ul className="flex flex-col gap-3.5">
              {results.map((lobby) => (
                <li key={lobby.id}>
                  <LobbyCard lobby={lobby} />
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}

export function LobbyCard({ lobby, note }: { lobby: LobbyCardData; note?: string }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-4 sm:flex-row sm:items-center">
      <TeamIcon id={lobby.id} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="text-2xl font-bold tracking-tight">{lobby.teamName}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Trophy aria-hidden="true" className="size-4 shrink-0 text-primary" />
          {lobby.kegiatan.title}
        </p>
        {note && <p className="text-sm font-semibold text-brand-700">{note}</p>}
        {lobby.openRoles.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Butuh</span>
            {lobby.openRoles.map((role, index) => (
              <span key={index} className="rounded-full bg-stone-50 px-2 py-1">
                {role}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        <SlotMeter status={lobby.status} filled={lobby.filledSlots} slots={lobby.slots} />
        <Link
          href={`/cari-tim/${lobby.id}`}
          aria-label={`Lihat lobby ${lobby.teamName}`}
          className={cn(buttonVariants({ variant: "pill" }), "px-6 font-semibold")}
        >
          Lihat lobby
        </Link>
      </div>
    </article>
  );
}
