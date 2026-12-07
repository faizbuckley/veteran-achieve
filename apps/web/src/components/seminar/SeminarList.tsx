"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { SeminarBanner } from "@/components/seminar/SeminarBanner";
import { SeminarCard, SeminarCardSkeleton } from "@/components/seminar/SeminarCard";
import { SeminarState } from "@/components/seminar/SeminarState";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { MODE_LABEL } from "@/lib/competition-format";
import { filterSeminars, monthKey, monthLabel, type SeminarFilters } from "@/lib/seminar-format";
import { getSeminars, type Seminar, type SeminarMode } from "@/lib/seminars";
import { cn } from "@/lib/utils";

const MODES: SeminarMode[] = ["HYBRID", "ONLINE", "OFFLINE"];
const NO_FILTERS: SeminarFilters = { query: "" };
const GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

function FilterButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <Button
      variant={selected ? "pill" : "pill-outline"}
      size="xl"
      aria-pressed={selected}
      onClick={onClick}
      className="px-6 text-base font-semibold"
    >
      {children}
    </Button>
  );
}

function SeminarResults({ seminars, now }: { seminars: Seminar[]; now: number }) {
  const [filters, setFilters] = useState(NO_FILTERS);

  // Pilihan filter hanya yang benar-benar ada di data.
  const months = [...new Map(seminars.map((s) => [monthKey(s.startsAt), monthLabel(s.startsAt)]))];
  const modes = MODES.filter((mode) => seminars.some((s) => s.mode === mode));
  const results = filterSeminars(seminars, filters);

  return (
    <>
      <SeminarBanner seminar={seminars[0]} now={now} />

      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
        />
        <input
          type="search"
          value={filters.query}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          placeholder="Cari judul seminar atau penyelenggara"
          aria-label="Cari judul seminar atau penyelenggara"
          className="h-12 w-full rounded-lg border border-brand-100 bg-card pr-4 pl-12 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
        />
      </div>

      <div role="group" aria-label="Filter seminar" className="flex flex-wrap gap-2">
        <FilterButton
          selected={!filters.month && !filters.mode}
          onClick={() => setFilters({ query: filters.query })}
        >
          Semua jadwal
        </FilterButton>
        {months.map(([key, label]) => (
          <FilterButton
            key={key}
            selected={filters.month === key}
            onClick={() => setFilters({ ...filters, month: filters.month === key ? undefined : key })}
          >
            {label}
          </FilterButton>
        ))}
        {modes.map((mode) => (
          <FilterButton
            key={mode}
            selected={filters.mode === mode}
            onClick={() => setFilters({ ...filters, mode: filters.mode === mode ? undefined : mode })}
          >
            {MODE_LABEL[mode]}
          </FilterButton>
        ))}
      </div>

      <p role="status" className="sr-only">
        {results.length} seminar ditampilkan
      </p>

      {results.length === 0 ? (
        <StateCard
          icon={SearchX}
          title="Tidak ada seminar yang cocok"
          description="Coba ubah kata kunci pencarian atau kurangi filter yang dipilih."
        >
          <Button variant="pill-outline" className="px-6" onClick={() => setFilters(NO_FILTERS)}>
            Tampilkan semua seminar
          </Button>
        </StateCard>
      ) : (
        <ul className={GRID}>
          {results.map((seminar) => (
            <li key={seminar.id}>
              <SeminarCard seminar={seminar} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function SeminarList() {
  const { state, retry } = useAsyncData(getSeminars);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Seminar</h1>
          <p className="text-sm font-normal text-muted-foreground">
            Jelajahi seminar internal UPNVJ untuk mendukung persiapan lomba.
          </p>
        </header>

        {state.status === "loading" && (
          <div role="status" className="flex flex-col gap-4 rounded-2xl border border-brand-100 p-6">
            <p className="text-base font-normal">Memuat seminar</p>
            <div className={GRID}>
              <SeminarCardSkeleton />
              <SeminarCardSkeleton />
              <SeminarCardSkeleton />
            </div>
          </div>
        )}

        {state.status === "error" && (
          <SeminarState
            error
            mascot="sad"
            title="Gagal memuat seminar"
            description="Terjadi kendala saat mengambil data. Coba lagi untuk memuat daftar."
            action={
              <Button variant="pill" size="xl" className="px-6 text-base font-semibold" onClick={retry}>
                Coba lagi
              </Button>
            }
          />
        )}

        {state.status === "success" &&
          (state.data.length === 0 ? (
            <SeminarState
              mascot="rest"
              title="Belum ada seminar mendatang"
              description="Jadwal seminar baru akan muncul di sini."
              action={
                <Link
                  href="/beranda"
                  className={cn(buttonVariants({ variant: "pill", size: "xl" }), "px-6 text-base font-semibold")}
                >
                  Kembali ke Beranda
                </Link>
              }
            />
          ) : (
            <SeminarResults seminars={state.data} now={state.loadedAt} />
          ))}
      </div>
    </div>
  );
}
