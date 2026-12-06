"use client";

import { useState } from "react";
import { CircleAlert, Search, SearchX } from "lucide-react";
import { BookmarkButton } from "@/components/lomba/BookmarkButton";
import { CompetitionCard, CompetitionCardSkeleton } from "@/components/lomba/CompetitionCard";
import { CompetitionFilterPanel } from "@/components/lomba/CompetitionFilterPanel";
import { FeaturedBanner } from "@/components/lomba/FeaturedBanner";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  filterCompetitions,
  getStatus,
  type CompetitionFilters,
} from "@/lib/competition-format";
import { getCompetitions } from "@/lib/competitions";

export function CompetitionList() {
  const { state, retry } = useAsyncData(getCompetitions);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<CompetitionFilters>({});

  const all = state.status === "success" ? state.data : [];
  const now = state.status === "success" ? state.loadedAt : 0;
  const results = filterCompetitions(all, query, filters, now);
  const categories = [...new Set(all.flatMap((c) => (c.category ? [c.category.name] : [])))];

  const narrowed = query.trim() !== "" || Object.keys(filters).some((key) => key !== "sort");
  const featured = narrowed
    ? undefined
    : all.find((c) => c.featured && getStatus(c, now) !== "closed");

  function reset() {
    setQuery("");
    setFilters({});
  }

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">
            Daftar Lomba
          </h1>
          <p className="text-sm font-normal text-muted-foreground">
            {state.status === "error"
              ? "Terjadi kendala saat mengambil data lomba."
              : "Cari lomba berdasarkan minat, waktu, biaya, dan format yang cocok untukmu."}
          </p>
        </header>

        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama lomba atau penyelenggara"
            aria-label="Cari nama lomba atau penyelenggara"
            className="h-12 w-full rounded-lg border border-brand-100 bg-card pr-4 pl-12 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          />
        </div>

        <CompetitionFilterPanel categories={categories} filters={filters} onChange={setFilters} />

        {state.status === "loading" && (
          <div role="status" className="flex flex-col gap-3.5">
            <span className="sr-only">Memuat daftar lomba…</span>
            <CompetitionCardSkeleton />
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

        {state.status === "success" && (
          <>
            {featured && <FeaturedBanner competition={featured} />}

            <p aria-live="polite" className="text-sm font-semibold text-muted-foreground">
              {narrowed
                ? `${results.length} hasil${query.trim() ? ` untuk “${query.trim()}”` : ""}`
                : "Hasil lomba"}
            </p>

            {results.length === 0 ? (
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
              <ul className="flex flex-col gap-3.5">
                {results.map((competition) => (
                  <li key={competition.id}>
                    <CompetitionCard
                      competition={competition}
                      now={now}
                      action={<BookmarkButton competitionId={competition.id} title={competition.title} />}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
