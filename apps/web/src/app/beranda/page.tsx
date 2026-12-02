"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppLayout } from "@/layouts/AppLayout";
import { useAuth } from "@/context/AuthContext";

interface LombaItem {
  id: string;
  title: string;
  organizer: string;
  category: string;
  level?: string | null;
  mode?: string | null;
  deadline?: string | null;
  teamSizeLabel?: string | null;
  prizeLabel?: string | null;
  statusLabel?: string | null;
  description?: string | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const CATEGORIES = [
  { label: "Desain UI/UX", icon: "🎨" },
  { label: "Hackathon", icon: "</>" },
  { label: "Bisnis", icon: "🏆" },
  { label: "Data", icon: "📄" },
];

function extractLombaList(payload: unknown): LombaItem[] {
  const root =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>).data ?? payload
      : [];

  const rawArray = Array.isArray(root)
    ? root
    : root &&
        typeof root === "object" &&
        Array.isArray((root as Record<string, unknown>).items)
      ? ((root as Record<string, unknown>).items as unknown[])
      : root &&
          typeof root === "object" &&
          Array.isArray((root as Record<string, unknown>).kegiatan)
        ? ((root as Record<string, unknown>).kegiatan as unknown[])
        : [];

  return rawArray
    .filter(
      (row): row is Record<string, unknown> =>
        Boolean(row && typeof row === "object"),
    )
    .map((row) => ({
      id: String(row.id ?? ""),
      title: String(row.title ?? row.name ?? row.nama ?? "Kompetisi"),
      organizer: String(
        row.organizer ??
          row.penyelenggara ??
          row.institution ??
          "Penyelenggara",
      ),
      category: String(row.category ?? row.kategori ?? "Umum"),
      level: typeof row.level === "string" ? row.level : null,
      mode: typeof row.mode === "string" ? row.mode : null,
      deadline:
        typeof row.registrationDeadline === "string"
          ? row.registrationDeadline
          : typeof row.deadline === "string"
            ? row.deadline
            : null,
      teamSizeLabel:
        typeof row.teamSizeLabel === "string"
          ? row.teamSizeLabel
          : typeof row.maxTeamSize === "number"
            ? `Tim ${row.maxTeamSize}`
            : null,
      prizeLabel: typeof row.prizeLabel === "string" ? row.prizeLabel : null,
      statusLabel:
        typeof row.statusLabel === "string"
          ? row.statusLabel
          : typeof row.status === "string"
            ? row.status
            : "Pendaftaran dibuka",
      description:
        typeof row.description === "string"
          ? row.description
          : typeof row.deskripsi === "string"
            ? row.deskripsi
            : null,
    }));
}

export default function BerandaPage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [lombaList, setLombaList] = useState<LombaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/api/kegiatan?page=1&limit=20`, {
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Gagal memuat data lomba dari server.");
        return res.json();
      })
      .then((json) => {
        if (active) setLombaList(extractLombaList(json));
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan saat memuat lomba.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(/\s+/)[0] || "Kamu";

  const filteredLomba = useMemo(() => {
    return lombaList.filter((item) => {
      const matchCategory = selectedCategory
        ? item.category.toLowerCase().includes(selectedCategory.toLowerCase())
        : true;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery = q
        ? item.title.toLowerCase().includes(q) ||
          item.organizer.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        : true;
      return matchCategory && matchQuery;
    });
  }, [lombaList, selectedCategory, searchQuery]);

  const featuredLomba = filteredLomba[0] ?? lombaList[0] ?? null;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Top Bar: Judul Halaman & Pencarian */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-lg font-bold text-slate-900">Beranda</h1>
          <div className="w-full max-w-md">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari lomba atau penyelenggara"
              className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#991B22] focus:outline-none"
            />
          </div>
        </div>

        {/* Grid Utama: Kolom Konten Kiri & Panel Kanan */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Kolom Utama (8 kolom) */}
          <div className="space-y-6 xl:col-span-8">
            {/* Hero Banner */}
            <section className="rounded-2xl bg-gradient-to-r from-[#8E161D] via-[#A61C24] to-[#C8323B] p-6 text-white shadow-sm">
              <p className="text-xs font-medium text-rose-100">
                Hai, {firstName}!
              </p>
              <h2 className="mt-1.5 text-xl font-bold sm:text-2xl">
                {featuredLomba?.title ?? "Kompetisi Desain Digital 2026"}
              </h2>
              <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-rose-100/90">
                {featuredLomba?.description ??
                  "Rancang solusi digital untuk kehidupan kampus dan temukan rekan tim terbaikmu."}
              </p>
              <div className="mt-4">
                <Link
                  href="/lomba"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#991B22] transition hover:bg-rose-50"
                >
                  Jelajahi lomba →
                </Link>
              </div>
            </section>

            {/* Jelajahi Kategori */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Jelajahi kategori
                </h2>
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-xs font-medium text-[#991B22] hover:underline"
                  >
                    Reset ({selectedCategory})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          prev === cat.label ? null : cat.label,
                        )
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-[#991B22] bg-rose-50 text-[#991B22]"
                          : "border-slate-200/80 bg-white text-slate-700 hover:border-rose-200"
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Lomba yang Bisa Kamu Ikuti */}
            <section>
              <div className="mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Lomba yang bisa kamu ikuti
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih kategori atau lomba yang ingin kamu ikuti
                </p>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-36 animate-pulse rounded-2xl border border-slate-200/70 bg-white p-5"
                    />
                  ))}
                </div>
              ) : errorMsg ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                  {errorMsg}
                </div>
              ) : filteredLomba.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                  Belum ada lomba yang cocok di database saat ini.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredLomba.map((lomba) => (
                    <article
                      key={lomba.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-rose-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-base font-bold text-[#991B22]">
                            {lomba.title.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {lomba.title}
                            </h3>
                            <p className="text-[11px] font-medium text-[#991B22]">
                              {lomba.category}
                              {lomba.level ? ` · ${lomba.level}` : ""}
                            </p>
                          </div>
                        </div>

                        {lomba.statusLabel && (
                          <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-semibold text-[#991B22]">
                            {lomba.statusLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        {lomba.deadline && (
                          <span>
                            {new Date(lomba.deadline).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </span>
                        )}
                        {lomba.mode && <span>{lomba.mode}</span>}
                        {lomba.teamSizeLabel && (
                          <span>{lomba.teamSizeLabel}</span>
                        )}
                        {lomba.prizeLabel && <span>{lomba.prizeLabel}</span>}
                      </div>

                      {lomba.description && (
                        <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">
                          {lomba.description}
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <div className="text-[11px]">
                          <span className="block text-slate-400">
                            Penyelenggara
                          </span>
                          <span className="font-medium text-slate-700">
                            {lomba.organizer}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Simpan
                          </button>
                          <Link
                            href={`/lomba/${encodeURIComponent(lomba.id)}`}
                            className="rounded-lg bg-[#991B22] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7D151B]"
                          >
                            Lihat detail
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Panel Kanan (4 kolom): Lobby Saya, Bookmark, Seminar Mendatang */}
          <aside className="space-y-4 xl:col-span-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-center">
              <h2 className="text-left text-sm font-bold text-slate-900">
                Lobby Saya
              </h2>
              <div className="mx-auto mt-4 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-sm text-[#991B22]">
                👥
              </div>
              <p className="mt-2.5 text-xs font-bold text-slate-900">
                Belum punya tim
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Gabung ke lobby yang masih membuka slot untuk lomba pilihanmu
              </p>
              <Link
                href="/cari-tim"
                className="mt-4 inline-block rounded-lg bg-[#991B22] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#7D151B]"
              >
                Cari tim
              </Link>
              <div className="mt-2.5">
                <Link
                  href="/cari-tim"
                  className="text-[11px] font-medium text-slate-500 hover:text-[#991B22]"
                >
                  Pilih lomba untuk buat lobby ›
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Bookmark</h2>
                <Link
                  href="/bookmark"
                  className="text-[11px] font-semibold text-[#991B22] hover:underline"
                >
                  Lihat semua ›
                </Link>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Simpan lomba favoritmu agar mudah diakses kembali.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">
                Seminar mendatang
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                Ikuti sesi pembekalan lomba dan persiapan tim.
              </p>
              <Link
                href="/seminar"
                className="mt-3 inline-block text-xs font-semibold text-[#991B22] hover:underline"
              >
                Lihat seminar ›
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}