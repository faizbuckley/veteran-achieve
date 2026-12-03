"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ChevronRight,
  Code2,
  Coins,
  Database,
  MapPin,
  Palette,
  Search,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { AppLayout } from "@/layouts/AppLayout";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:4000";

function buildApiUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (RAW_API_URL.endsWith("/api") && path.startsWith("/api/")) {
    return `${RAW_API_URL}${path.slice(4)}`;
  }
  return `${RAW_API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function readText(val: unknown, fallback = ""): string {
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    for (const key of ["name", "title", "label", "nama", "judul"]) {
      if (typeof obj[key] === "string" && obj[key].trim()) {
        return obj[key].trim();
      }
    }
  }
  return fallback;
}

function formatFeeLabel(rawFee: unknown, rawPrice?: unknown): string {
  const candidates = [rawFee, rawPrice];

  for (const val of candidates) {
    if (val === null || val === undefined || val === "") continue;

    if (typeof val === "number") {
      if (Number.isNaN(val)) continue;
      if (val <= 0) return "Gratis";
      return `Rp${val.toLocaleString("id-ID")}`;
    }

    if (typeof val === "string") {
      const cleaned = val.trim();
      if (!cleaned) continue;

      const lower = cleaned.toLowerCase();
      if (
        lower === "gratis" ||
        lower === "free" ||
        /^rp\s*0([.,]0+)?$/i.test(cleaned) ||
        /^0([.,]0+)?$/.test(cleaned)
      ) {
        return "Gratis";
      }

      const digitsOnly = cleaned.replace(/[^\d.-]/g, "");
      const numeric = Number(digitsOnly);
      if (
        digitsOnly !== "" &&
        !Number.isNaN(numeric) &&
        !/[a-zA-Z]/.test(cleaned.replace(/rp/gi, ""))
      ) {
        if (numeric <= 0) return "Gratis";
        return `Rp${numeric.toLocaleString("id-ID")}`;
      }

      return cleaned;
    }

    if (typeof val === "object") {
      const extracted = readText(val, "");
      if (extracted) {
        return formatFeeLabel(extracted);
      }
    }
  }

  return "";
}

interface LombaItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  modeOrLocation: string;
  teamFormat: string;
  feeLabel: string;
  prizeLabel: string;
  organizer: string;
  statusLabel: string;
  posterUrl: string | null;
  deadlineRaw: string | null;
  periodLabel: string;
  isBookmarked: boolean;
}

interface BookmarkSummaryItem {
  id: string;
  lombaId: string;
  title: string;
  subtitle: string;
}

interface LobbySummary {
  hasTeam: boolean;
  teamName?: string;
  roleLabel?: string;
  memberCount?: number;
}

const QUICK_CATEGORIES = [
  { label: "Desain UI/UX", icon: Palette },
  { label: "Hackathon", icon: Code2 },
  { label: "Bisnis", icon: Trophy },
  { label: "Data", icon: Database },
];

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

function parseDateSafe(raw: string | null): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDeadlineBox(raw: string | null): { day: string; month: string } {
  const d = parseDateSafe(raw);
  if (!d) return { day: "--", month: "TGL" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: MONTHS_SHORT[d.getMonth()] || "TGL",
  };
}

function formatDateShortId(raw: string | null): string {
  const d = parseDateSafe(raw);
  if (!d) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normalizeLomba(raw: unknown, bookmarkedIds: Set<string>): LombaItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const id = readText(item.id ?? item.slug ?? item.uuid);
  const title = readText(item.title ?? item.name ?? item.judul);
  if (!id && !title) return null;

  const resolvedId = id || title;
  const category = readText(
    item.category ?? item.kategori ?? item.bidang,
    "Umum",
  );
  const level = readText(item.level ?? item.tingkat ?? item.scope, "");
  const subtitleParts = [category, level].filter(Boolean);

  const modeRaw = readText(item.mode ?? item.lokasi ?? item.location, "Online");
  const teamRaw = readText(
    item.teamFormat ?? item.tipeTim ?? item.participantType,
    "",
  );
  const feeLabel = formatFeeLabel(
    item.fee ?? item.biaya ?? item.registrationFee,
    item.price,
  );
  const prizeRaw = readText(item.prize ?? item.hadiah ?? item.totalPrize, "");

  const deadlineRaw =
    readText(
      item.deadline ??
        item.registrationDeadline ??
        item.tenggat ??
        item.endDate ??
        item.tanggalSelesai,
      "",
    ) || null;

  const startRaw = readText(item.startDate ?? item.tanggalMulai, "");
  const periodLabel =
    readText(item.period ?? item.periode, "") ||
    (startRaw && deadlineRaw
      ? `${formatDateShortId(startRaw)} – ${formatDateShortId(deadlineRaw)}`
      : formatDateShortId(deadlineRaw) || "Terbuka");

  const organizer = readText(
    item.organizer ?? item.penyelenggara ?? item.host,
    "Penyelenggara Kampus",
  );

  const statusLabel = readText(
    item.statusLabel ?? item.status ?? item.registrationStatus,
    "Pendaftaran dibuka",
  );

  const posterUrl =
    readText(item.posterUrl ?? item.bannerUrl ?? item.imageUrl ?? item.image, "") ||
    null;

  const description = readText(
    item.description ?? item.deskripsi ?? item.ringkasan,
    "Ikuti kompetisi, susun strategi terbaik bersama tim, dan raih prestasi.",
  );

  const isBookmarked =
    Boolean(item.isBookmarked ?? item.bookmarked) || bookmarkedIds.has(resolvedId);

  return {
    id: resolvedId,
    title: title || "Kompetisi",
    subtitle: subtitleParts.join(" · ") || "Kompetisi",
    description,
    category,
    level,
    modeOrLocation: modeRaw || "Online",
    teamFormat: teamRaw,
    feeLabel,
    prizeLabel: prizeRaw,
    organizer,
    statusLabel,
    posterUrl,
    deadlineRaw,
    periodLabel,
    isBookmarked,
  };
}

function extractArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "items", "kegiatan", "lomba", "bookmarks", "results"]) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
      if (obj[key] && typeof obj[key] === "object") {
        const nested = obj[key] as Record<string, unknown>;
        for (const innerKey of ["items", "data", "kegiatan", "lomba", "list"]) {
          if (Array.isArray(nested[innerKey])) return nested[innerKey] as unknown[];
        }
      }
    }
  }
  return [];
}

export default function BerandaPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [referenceNow, setReferenceNow] = useState<number | null>(null);
  const [lombaList, setLombaList] = useState<LombaItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkSummaryItem[]>([]);
  const [lobby, setLobby] = useState<LobbySummary>({ hasTeam: false });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const firstName = useMemo(() => {
    const raw = user?.name?.trim();
    if (!raw) return "Mahasiswa";
    return raw.split(/\s+/)[0];
  }, [user?.name]);

  const fetchAndApplyBerandaData = useCallback(async (isCancelled?: () => boolean) => {
    try {
      const [kegiatanRes, bookmarkRes, lobbyRes] = await Promise.allSettled([
        fetch(buildApiUrl("/api/kegiatan?page=1&limit=20"), {
          credentials: "include",
          cache: "no-store",
        }),
        fetch(buildApiUrl("/api/bookmarks"), {
          credentials: "include",
          cache: "no-store",
        }),
        fetch(buildApiUrl("/api/lobbies/me"), {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (isCancelled?.()) return;
      setReferenceNow(Date.now());

      const bookmarkedSet = new Set<string>();
      const parsedBookmarks: BookmarkSummaryItem[] = [];

      if (bookmarkRes.status === "fulfilled" && bookmarkRes.value.ok) {
        const bmJson = await bookmarkRes.value.json().catch(() => null);
        const bmArr = extractArray(bmJson);
        for (const rawBm of bmArr) {
          if (!rawBm || typeof rawBm !== "object") continue;
          const obj = rawBm as Record<string, unknown>;
          const nestedLomba =
            obj.kegiatan && typeof obj.kegiatan === "object"
              ? (obj.kegiatan as Record<string, unknown>)
              : obj.lomba && typeof obj.lomba === "object"
                ? (obj.lomba as Record<string, unknown>)
                : obj;

          const lombaId = readText(
            obj.kegiatanId ?? obj.lombaId ?? nestedLomba.id ?? obj.id,
          );
          const title = readText(
            nestedLomba.title ?? nestedLomba.name ?? nestedLomba.judul ?? obj.title,
            "Lomba Tersimpan",
          );
          const subtitle = readText(
            nestedLomba.category ?? nestedLomba.kategori ?? obj.subtitle,
            "",
          );

          if (lombaId) {
            bookmarkedSet.add(lombaId);
            parsedBookmarks.push({
              id: readText(obj.id, lombaId),
              lombaId,
              title,
              subtitle,
            });
          }
        }
      }

      if (isCancelled?.()) return;
      setBookmarks(parsedBookmarks);

      if (kegiatanRes.status === "fulfilled" && kegiatanRes.value.ok) {
        const kegJson = await kegiatanRes.value.json().catch(() => null);
        const kegArr = extractArray(kegJson);
        const normalized = kegArr
          .map((item) => normalizeLomba(item, bookmarkedSet))
          .filter((item): item is LombaItem => item !== null);
        if (!isCancelled?.()) {
          setLombaList(normalized);
          setErrorMsg(null);
        }
      } else if (!isCancelled?.()) {
        setLombaList([]);
        setErrorMsg("Belum dapat memuat daftar lomba dari server.");
      }

      if (lobbyRes.status === "fulfilled" && lobbyRes.value.ok) {
        const lobbyJson = await lobbyRes.value.json().catch(() => null);
        const dataObj =
          lobbyJson && typeof lobbyJson === "object"
            ? ((lobbyJson as Record<string, unknown>).data ?? lobbyJson)
            : null;

        if (!isCancelled?.()) {
          if (dataObj && typeof dataObj === "object") {
            const d = dataObj as Record<string, unknown>;
            const teamObj =
              d.team && typeof d.team === "object"
                ? (d.team as Record<string, unknown>)
                : d.lobby && typeof d.lobby === "object"
                  ? (d.lobby as Record<string, unknown>)
                  : d;

            const teamName = readText(
              teamObj.name ?? teamObj.title ?? teamObj.teamName,
            );
            const hasTeam = Boolean(d.hasTeam ?? teamName);
            const membersArr = Array.isArray(teamObj.members)
              ? teamObj.members
              : Array.isArray(d.members)
                ? d.members
                : [];

            setLobby({
              hasTeam,
              teamName: teamName || undefined,
              roleLabel: readText(d.role ?? teamObj.role, "Anggota Tim"),
              memberCount:
                typeof teamObj.memberCount === "number"
                  ? teamObj.memberCount
                  : membersArr.length || undefined,
            });
          } else {
            setLobby({ hasTeam: false });
          }
        }
      } else if (!isCancelled?.()) {
        setLobby({ hasTeam: false });
      }
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchAndApplyBerandaData(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [fetchAndApplyBerandaData]);

  const heroSlides = useMemo(() => {
    if (lombaList.length === 0) {
      return [
        {
          id: "welcome",
          badge: `Hai, ${firstName}!`,
          title: "Temukan Lomba, Bentuk Tim & Raih Prestasi",
          description:
            "Jelajahi kompetisi terbaru, pantau tenggat pendaftaran, dan temukan rekan tim yang cocok di Veteran Achieve.",
          ctaLabel: "Jelajahi lomba",
          ctaHref: "/lomba",
        },
      ];
    }
    return lombaList.slice(0, 5).map((item) => ({
      id: item.id,
      badge: `Hai, ${firstName}! · ${item.subtitle}`,
      title: item.title,
      description: item.description,
      ctaLabel: "Jelajahi lomba",
      ctaHref: `/lomba/${item.id}`,
    }));
  }, [lombaList, firstName]);

  const activeSlide = heroSlides[heroIndex % heroSlides.length] || heroSlides[0];

  const upcomingDeadlines = useMemo(() => {
    const withDates = lombaList
      .map((item) => ({
        item,
        ts: parseDateSafe(item.deadlineRaw)?.getTime() ?? Number.POSITIVE_INFINITY,
      }))
      .sort((a, b) => {
        if (referenceNow !== null) {
          const aFuture = a.ts >= referenceNow;
          const bFuture = b.ts >= referenceNow;
          if (aFuture && !bFuture) return -1;
          if (!aFuture && bFuture) return 1;
        }
        return a.ts - b.ts;
      });

    return withDates.slice(0, 3).map((entry) => entry.item);
  }, [lombaList, referenceNow]);

  const categoryOptions = useMemo(() => {
    const dynamicCats = lombaList
      .map((item) => item.category)
      .filter((c) => Boolean(c) && c !== "Umum");

    const merged: string[] = [];
    for (const c of [...QUICK_CATEGORIES.map((q) => q.label), ...dynamicCats]) {
      if (!merged.some((existing) => existing.toLowerCase() === c.toLowerCase())) {
        merged.push(c);
      }
    }
    return merged.slice(0, 6);
  }, [lombaList]);

  const filteredLomba = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lombaList.filter((item) => {
      const matchCat =
        !selectedCategory ||
        item.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        item.title.toLowerCase().includes(selectedCategory.toLowerCase());

      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.organizer.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);

      return matchCat && matchQuery;
    });
  }, [lombaList, selectedCategory, searchQuery]);

  async function handleToggleBookmark(item: LombaItem) {
    if (togglingId) return;
    setTogglingId(item.id);

    const nextBookmarked = !item.isBookmarked;

    setLombaList((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, isBookmarked: nextBookmarked } : row,
      ),
    );
    setBookmarks((prev) => {
      if (nextBookmarked) {
        if (prev.some((b) => b.lombaId === item.id)) return prev;
        return [
          {
            id: `bm-${item.id}`,
            lombaId: item.id,
            title: item.title,
            subtitle: item.subtitle,
          },
          ...prev,
        ];
      }
      return prev.filter((b) => b.lombaId !== item.id);
    });

    try {
      const res = await fetch(buildApiUrl("/api/bookmarks"), {
        method: nextBookmarked ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          kegiatanId: item.id,
          lombaId: item.id,
        }),
      });

      if (!res.ok) {
        await fetchAndApplyBerandaData();
      }
    } catch {
      await fetchAndApplyBerandaData();
    } finally {
      setTogglingId(null);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const el = document.getElementById("daftar-lomba-section");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Beranda
          </h1>

          <form
            onSubmit={handleSearchSubmit}
            className="relative w-full sm:w-80 md:w-96"
          >
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.8}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari lomba atau penyelenggara"
              aria-label="Cari lomba atau penyelenggara"
              className="w-full rounded-full border border-slate-200/90 bg-white py-2 pr-4 pl-10 text-xs text-slate-800 shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-[#991B22] focus:ring-2 focus:ring-[#991B22]/15"
            />
          </form>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#991B22] via-[#83151B] to-[#5A0B10] p-6 text-white shadow-[0_12px_30px_rgba(153,27,34,0.22)] sm:p-7">
              <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-20 right-12 h-48 w-48 rounded-full bg-rose-300/15 blur-2xl" />

              <div className="relative z-10 max-w-xl space-y-3">
                <p className="text-xs font-medium text-rose-100/90">
                  {activeSlide.badge}
                </p>
                <h2 className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
                  {activeSlide.title}
                </h2>
                <p className="line-clamp-2 text-xs leading-relaxed text-rose-100/85 sm:text-sm">
                  {activeSlide.description}
                </p>

                <div className="pt-2">
                  <Link
                    href={activeSlide.ctaHref}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#991B22] shadow-sm transition hover:bg-rose-50"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </Link>
                </div>
              </div>

              {heroSlides.length > 1 && (
                <div className="relative z-10 mt-5 flex items-center justify-center gap-2">
                  {heroSlides.map((slide, idx) => {
                    const active = idx === heroIndex % heroSlides.length;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={`Slide ${idx + 1}`}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          active
                            ? "w-5 bg-white"
                            : "w-1.5 bg-white/45 hover:bg-white/75",
                        )}
                      />
                    );
                  })}
                </div>
              )}
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Deadline terdekat
                </h2>
                <Link
                  href="/lomba"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#991B22] hover:underline"
                >
                  <span>Lihat semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                {loading ? (
                  <div className="space-y-3 p-4">
                    <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                    <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                  </div>
                ) : upcomingDeadlines.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">
                    Belum ada jadwal deadline lomba aktif saat ini.
                  </p>
                ) : (
                  upcomingDeadlines.map((item) => {
                    const box = formatDeadlineBox(item.deadlineRaw);
                    return (
                      <Link
                        key={item.id}
                        href={`/lomba/${item.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-rose-50/40"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-rose-50 text-[#991B22] ring-1 ring-rose-200/70">
                            <span className="text-xs font-extrabold leading-none">
                              {box.day}
                            </span>
                            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700/80">
                              {box.month}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 sm:text-[13px]">
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-slate-500">
                          <span className="hidden sm:inline">
                            {item.feeLabel
                              ? `${item.feeLabel} · ${item.modeOrLocation}`
                              : item.modeOrLocation}
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Jelajahi kategori
                </h2>
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-xs font-semibold text-[#991B22] hover:underline"
                  >
                    Reset ({selectedCategory})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {categoryOptions.map((catLabel) => {
                  const matchedQuick = QUICK_CATEGORIES.find(
                    (q) => q.label.toLowerCase() === catLabel.toLowerCase(),
                  );
                  const CatIcon = matchedQuick?.icon || Sparkles;
                  const isSelected =
                    selectedCategory?.toLowerCase() === catLabel.toLowerCase();

                  return (
                    <button
                      key={catLabel}
                      type="button"
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          prev?.toLowerCase() === catLabel.toLowerCase()
                            ? null
                            : catLabel,
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
                        isSelected
                          ? "border-[#991B22] bg-rose-50 text-[#991B22] shadow-2xs"
                          : "border-slate-200/90 bg-white text-slate-700 hover:border-rose-200 hover:bg-rose-50/40",
                      )}
                    >
                      <CatIcon
                        className={cn(
                          "h-3.5 w-3.5",
                          isSelected ? "text-[#991B22]" : "text-[#991B22]/80",
                        )}
                        strokeWidth={1.9}
                      />
                      <span>{catLabel}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section id="daftar-lomba-section" className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Lomba yang bisa kamu ikuti
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih kategori atau lomba yang ingin kamu ikuti
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs text-[#991B22]">
                  {errorMsg}
                </div>
              )}

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-44 animate-pulse rounded-2xl border border-slate-200/70 bg-white p-5"
                    />
                  ))}
                </div>
              ) : filteredLomba.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    Tidak ada lomba yang cocok
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Coba ubah kata kunci pencarian atau pilih kategori lain.
                  </p>
                  {(searchQuery || selectedCategory) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory(null);
                      }}
                      className="mt-3 inline-flex items-center rounded-full bg-[#991B22] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#7D151B]"
                    >
                      Tampilkan semua lomba
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredLomba.map((item) => {
                    const initial =
                      item.title.trim().charAt(0).toUpperCase() || "L";

                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs transition hover:border-rose-200/90"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3.5">
                            {item.posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.posterUrl}
                                alt={item.title}
                                className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-base font-bold text-[#991B22] ring-1 ring-rose-200/70">
                                {initial}
                              </div>
                            )}

                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                                {item.title}
                              </h3>
                              <p className="truncate text-xs font-medium text-[#991B22]">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-[#991B22]">
                            {item.statusLabel}
                          </span>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>{item.periodLabel}</span>
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            <span>{item.modeOrLocation}</span>
                          </span>

                          {item.teamFormat && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1">
                              <Users className="h-3.5 w-3.5 text-slate-400" />
                              <span>{item.teamFormat}</span>
                            </span>
                          )}

                          {(item.feeLabel || item.prizeLabel) && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1">
                              <Coins className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {[item.feeLabel, item.prizeLabel]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                          )}
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {item.description}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-400">
                              Penyelenggara
                            </p>
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {item.organizer}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              disabled={togglingId === item.id}
                              onClick={() => handleToggleBookmark(item)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
                                item.isBookmarked
                                  ? "border-rose-200 bg-rose-50 text-[#991B22]"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                              )}
                            >
                              {item.isBookmarked ? (
                                <>
                                  <BookmarkCheck className="h-3.5 w-3.5 text-[#991B22]" />
                                  <span>Tersimpan</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3.5 w-3.5 text-slate-500" />
                                  <span>Simpan</span>
                                </>
                              )}
                            </button>

                            <Link
                              href={`/lomba/${item.id}`}
                              className="inline-flex items-center rounded-xl bg-[#991B22] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#7D151B]"
                            >
                              Lihat detail
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-5 xl:col-span-4">
            <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900">Lobby Saya</h2>

              {lobby.hasTeam ? (
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl bg-rose-50/70 p-3.5 ring-1 ring-rose-100">
                    <p className="text-xs font-bold text-[#991B22]">
                      {lobby.teamName || "Tim Aktif"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {lobby.roleLabel || "Anggota Tim"}
                      {typeof lobby.memberCount === "number"
                        ? ` · ${lobby.memberCount} anggota`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href="/cari-tim"
                      className="inline-flex items-center justify-center rounded-xl bg-[#991B22] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#7D151B]"
                    >
                      Kelola tim
                    </Link>
                    <Link
                      href="/lomba"
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#991B22] hover:underline"
                    >
                      <span>Cari lomba</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-col items-center text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-[#991B22]">
                    <Users className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-900">
                    Belum punya tim
                  </p>
                  <p className="mt-1 max-w-[240px] text-[11px] leading-relaxed text-slate-500">
                    Gabung ke lobby yang masih membuka slot untuk lomba
                    pilihanmu
                  </p>

                  <button
                    type="button"
                    onClick={() => router.push("/cari-tim")}
                    className="mt-3.5 inline-flex items-center justify-center rounded-xl bg-[#991B22] px-5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#7D151B]"
                  >
                    Cari tim
                  </button>

                  <Link
                    href="/lomba"
                    className="mt-3 inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 transition hover:text-[#991B22]"
                  >
                    <span>Pilih lomba untuk buat lobby</span>
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Bookmark</h2>
                <Link
                  href="/bookmark"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#991B22] hover:underline"
                >
                  <span>Lihat semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {bookmarks.length === 0 ? (
                <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
                  Simpan lomba favoritmu agar mudah diakses kembali.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {bookmarks.slice(0, 3).map((bm) => (
                    <li key={bm.id} className="py-2 first:pt-0 last:pb-0">
                      <Link
                        href={`/lomba/${bm.lombaId}`}
                        className="flex items-center justify-between gap-2 rounded-lg py-1 transition hover:text-[#991B22]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {bm.title}
                          </p>
                          {bm.subtitle && (
                            <p className="truncate text-[11px] text-slate-500">
                              {bm.subtitle}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900">
                Seminar mendatang
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Ikuti sesi pembekalan lomba dan persiapan tim.
              </p>
              <Link
                href="/seminar"
                className="mt-3 inline-flex items-center gap-0.5 text-xs font-semibold text-[#991B22] hover:underline"
              >
                <span>Lihat seminar</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}