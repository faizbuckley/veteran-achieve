"use client";

import { useRef, useState, type FormEvent } from "react";
import { CircleAlert, Search, SearchX } from "lucide-react";
import { BookmarkPanel } from "@/components/dashboard/BookmarkPanel";
import { CategoryShortcuts } from "@/components/dashboard/CategoryShortcuts";
import { DeadlineList } from "@/components/dashboard/DeadlineList";
import { HeroCarousel } from "@/components/dashboard/HeroCarousel";
import { LobbyPanel } from "@/components/dashboard/LobbyPanel";
import { SeminarPanel } from "@/components/dashboard/SeminarPanel";
import { BookmarkButton } from "@/components/lomba/BookmarkButton";
import { CompetitionCard, CompetitionCardSkeleton } from "@/components/lomba/CompetitionCard";
import { CompetitionFilterPanel } from "@/components/lomba/CompetitionFilterPanel";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useBookmarks } from "@/hooks/useBookmarks";
import { filterCompetitions, getStatus, type CompetitionFilters } from "@/lib/competition-format";
import { getCompetitions } from "@/lib/competitions";

const SLIDE_COUNT = 5;
const DEADLINE_COUNT = 3;

export function DashboardView() {
  const { user } = useAuth();
  const { state, retry } = useAsyncData(getCompetitions);
  const { ids: savedIds, toggle } = useBookmarks(user?.id);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<CompetitionFilters>({});
  const listRef = useRef<HTMLElement>(null);

  const all = state.status === "success" ? state.data : [];
  const now = state.status === "success" ? state.loadedAt : 0;
  const loading = state.status === "loading";

  // Sudah terurut dari deadline terdekat.
  const joinable = filterCompetitions(all, "", {}, now).filter((c) => getStatus(c, now) !== "closed");
  const slides = [...joinable]
    .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false))
    .slice(0, SLIDE_COUNT);

  // Lomba yang sudah ditutup hanya muncul bila diminta lewat filter status.
  const results = filterCompetitions(filters.status ? all : joinable, query, filters, now);
  const categories = [...new Set(all.flatMap((c) => (c.category ? [c.category.name] : [])))];
  const saved = savedIds.flatMap((id) => all.find((c) => c.id === id) ?? []);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Mahasiswa";

  const scrollToList = () => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    scrollToList();
  }

  function selectCategory(category: string) {
    const selected = filters.category === category;
    setFilters({ ...filters, category: selected ? undefined : category });
    if (!selected) scrollToList();
  }

  function reset() {
    setQuery("");
    setFilters({});
  }

  // Kunci yang bernilai undefined tidak dihitung sebagai filter aktif.
  const activeFilters = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined),
  ) as CompetitionFilters;

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:gap-[90px]">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Beranda</h1>
          <form role="search" onSubmit={handleSearch} className="relative w-full max-w-[632px]">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-primary"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari lomba atau penyelenggara"
              aria-label="Cari lomba atau penyelenggara"
              className="h-[46px] w-full rounded-full border border-brand-100 bg-card pr-4 pl-11 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            />
          </form>
        </header>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_304px]">
          <div className="flex min-w-0 flex-col gap-6">
            <HeroCarousel slides={slides} name={firstName} />
            <DeadlineList items={joinable.slice(0, DEADLINE_COUNT)} loading={loading} />
            <CategoryShortcuts selected={filters.category} onSelect={selectCategory} />
          </div>
          <aside className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
            <LobbyPanel />
            <BookmarkPanel items={saved} />
            <SeminarPanel />
          </aside>
        </div>

        <section ref={listRef} className="flex scroll-mt-4 flex-col gap-4 border-t border-brand-100 pt-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Lomba yang bisa kamu ikuti</h2>
            <p className="mt-1 text-sm font-normal text-muted-foreground">
              Pilih kategori atau urutan yang ingin kamu lihat.
            </p>
          </div>

          <CompetitionFilterPanel categories={categories} filters={activeFilters} onChange={setFilters} />

          {loading && (
            <div role="status" className="flex flex-col gap-4">
              <span className="sr-only">Memuat daftar lomba…</span>
              <CompetitionCardSkeleton />
              <CompetitionCardSkeleton />
            </div>
          )}

          {state.status === "error" && (
            <StateCard
              icon={CircleAlert}
              tone="error"
              title="Daftar lomba gagal dimuat"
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
                title="Tidak ada lomba yang cocok"
                description="Coba ubah kata kunci pencarian atau kurangi filter yang dipilih."
              >
                <Button variant="pill-outline" className="px-6" onClick={reset}>
                  Tampilkan semua lomba
                </Button>
              </StateCard>
            ) : (
              <ul className="flex flex-col gap-4">
                {results.map((competition) => (
                  <li key={competition.id}>
                    <CompetitionCard
                      competition={competition}
                      now={now}
                      action={
                        <BookmarkButton
                          title={competition.title}
                          saved={savedIds.includes(competition.id)}
                          onToggle={() => toggle(competition.id)}
                        />
                      }
                    />
                  </li>
                ))}
              </ul>
            ))}
        </section>
      </div>
    </div>
  );
}
