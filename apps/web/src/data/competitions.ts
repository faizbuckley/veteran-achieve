// Data dummy lomba. Nama kolom mengikuti respons API (docs/api.md, GET /kegiatan)
// supaya integrasi backend tidak perlu mengubah komponen UI.

export type CompetitionMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type CompetitionLevel = "KAMPUS" | "REGIONAL" | "NASIONAL" | "INTERNASIONAL";
export type ParticipantType = "INDIVIDU" | "TIM";
export type CompetitionRegion = "JABODETABEK" | "JAWA" | "LUAR_JAWA";

export interface CompetitionCategory {
  id: number;
  name: string;
}

/** Cabang lomba. Belum ada di backend. */
export interface CompetitionBranch {
  name: string;
  mode: CompetitionMode;
  tipePeserta: ParticipantType;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  deadline: string;
  fee: number;
  prizePool: number | null;
}

export interface Competition {
  id: string;
  /** Dipakai di URL. Backend belum punya slug; isi dengan `id` saat integrasi. */
  slug: string;
  title: string;
  organizer: string;
  category: CompetitionCategory | null;
  tingkat: CompetitionLevel;
  mode: CompetitionMode;
  region: CompetitionRegion | null;
  location: string | null;
  tipePeserta: ParticipantType;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  fee: number;
  prizePool: number | null;
  posterUrl: string | null;
  registrationOpenAt: string | null;
  deadline: string;

  // Kolom di bawah ini belum dikirim GET /kegiatan.
  createdAt?: string;
  description?: string;
  participantCount?: number;
  featured?: boolean;
  branches?: CompetitionBranch[];
}

export interface CompetitionTimelineItem {
  label: string;
  date: string;
}

export interface CompetitionDetail extends Competition {
  description: string;
  /** Satu syarat per baris. */
  requirements: string;
  timeline: CompetitionTimelineItem[];
  announcementAt: string | null;
  guidebookUrl: string | null;
  registerUrl: string;
  /** Belum ada di backend. */
  benefits?: string[];
}

const DAY_MS = 86_400_000;

const CATEGORY = {
  uiux: { id: 1, name: "Desain UI/UX" },
  hackathon: { id: 2, name: "Hackathon" },
  bisnis: { id: 3, name: "Bisnis" },
  data: { id: 4, name: "Data" },
  debat: { id: 5, name: "Debat" },
  web: { id: 6, name: "Web Development" },
  siber: { id: 7, name: "Keamanan Siber" },
  grafis: { id: 8, name: "Desain Grafis" },
} satisfies Record<string, CompetitionCategory>;

/**
 * Tanggal dihitung relatif terhadap `now`, jadi status Buka, Segera Ditutup,
 * dan Ditutup tetap terwakili kapan pun aplikasi dijalankan.
 */
export function buildDummyCompetitions(now: Date): CompetitionDetail[] {
  const wibDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
  const at = (offsetDays: number, time = "23:59") =>
    `${wibDay.format(new Date(now.getTime() + offsetDays * DAY_MS))}T${time}:00+07:00`;

  const schedule = (open: number, close: number, announce: number) => ({
    createdAt: at(open - 7, "09:00"),
    registrationOpenAt: at(open, "00:00"),
    deadline: at(close),
    announcementAt: at(announce, "19:00"),
    timeline: [
      { label: "Pendaftaran dibuka", date: at(open, "00:00") },
      { label: "Pendaftaran ditutup", date: at(close) },
      { label: "Seleksi karya", date: at(close + 5, "09:00") },
      { label: "Pengumuman pemenang", date: at(announce, "19:00") },
    ],
  });

  const links = (slug: string) => ({
    registerUrl: `https://example.com/daftar/${slug}`,
    guidebookUrl: `https://example.com/guidebook/${slug}.pdf`,
  });

  const item = (data: Omit<CompetitionDetail, "id" | "registerUrl" | "guidebookUrl">) => ({
    id: `dummy-${data.slug}`,
    ...links(data.slug),
    ...data,
  });

  const desain = schedule(-2, 11, 25);

  return [
    item({
      slug: "kompetisi-desain-digital-2026",
      title: "Kompetisi Desain Digital 2026",
      organizer: "Himpunan Sistem Informasi UPNVJ",
      category: CATEGORY.uiux,
      tingkat: "NASIONAL",
      mode: "ONLINE",
      region: null,
      location: null,
      tipePeserta: "TIM",
      teamSizeMin: 2,
      teamSizeMax: 4,
      fee: 0,
      prizePool: 8_000_000,
      posterUrl: "/img/lomba/cover-uiux.jpg",
      participantCount: 12,
      featured: true,
      description:
        "Rancang solusi digital untuk masalah sehari-hari mahasiswa. Tim mengumpulkan riset singkat, rancangan antarmuka, dan prototipe yang dapat dicoba.",
      requirements:
        "Mahasiswa aktif D3, D4, atau S1\nSatu orang hanya boleh terdaftar di satu tim\nKarya orisinal dan belum pernah memenangkan lomba lain",
      benefits: [
        "E-sertifikat untuk seluruh peserta",
        "Sesi umpan balik bersama juri untuk 10 finalis",
        "Karya pemenang dipamerkan di pekan inovasi kampus",
      ],
      branches: [
        {
          name: "UI/UX Design",
          mode: "ONLINE",
          tipePeserta: "TIM",
          teamSizeMin: 2,
          teamSizeMax: 4,
          deadline: desain.deadline,
          fee: 0,
          prizePool: 3_000_000,
        },
        {
          name: "Web Development",
          mode: "ONLINE",
          tipePeserta: "TIM",
          teamSizeMin: 2,
          teamSizeMax: 3,
          deadline: desain.deadline,
          fee: 0,
          prizePool: 3_000_000,
        },
        {
          name: "Data Storytelling",
          mode: "ONLINE",
          tipePeserta: "INDIVIDU",
          teamSizeMin: null,
          teamSizeMax: null,
          deadline: desain.deadline,
          fee: 0,
          prizePool: 2_000_000,
        },
      ],
      ...desain,
    }),
    item({
      slug: "hackathon-kota-cerdas",
      title: "Hackathon Kota Cerdas",
      organizer: "Komunitas Teknologi Jakarta",
      category: CATEGORY.hackathon,
      tingkat: "REGIONAL",
      mode: "OFFLINE",
      region: "JABODETABEK",
      location: "Jakarta",
      tipePeserta: "TIM",
      teamSizeMin: 3,
      teamSizeMax: 5,
      fee: 50_000,
      prizePool: 15_000_000,
      posterUrl: "/img/lomba/cover-hackathon.jpg",
      participantCount: 18,
      description:
        "Bangun prototipe teknologi untuk menjawab tantangan perkotaan dalam dua hari.",
      requirements:
        "Mahasiswa aktif dari perguruan tinggi mana pun\nMembawa laptop sendiri\nSeluruh anggota hadir di lokasi selama acara",
      benefits: [
        "Mentoring teknis selama hackathon",
        "Konsumsi dua hari",
        "E-sertifikat peserta",
      ],
      ...schedule(-5, 13, 24),
    }),
    item({
      slug: "student-business-case-challenge",
      title: "Student Business Case Challenge",
      organizer: "UKM Kewirausahaan Mahasiswa",
      category: CATEGORY.bisnis,
      tingkat: "NASIONAL",
      mode: "ONLINE",
      region: null,
      location: null,
      tipePeserta: "TIM",
      teamSizeMin: 2,
      teamSizeMax: 3,
      fee: 0,
      prizePool: 6_000_000,
      posterUrl: "/img/lomba/cover-bisnis.jpg",
      participantCount: 9,
      description: "Analisis kasus bisnis dan ajukan rekomendasi yang bisa diterapkan.",
      requirements: "Mahasiswa aktif D3, D4, atau S1\nAnggota tim berasal dari kampus yang sama",
      benefits: ["Kelas analisis kasus sebelum babak penyisihan", "E-sertifikat peserta"],
      ...schedule(3, 19, 33),
    }),
    item({
      slug: "data-storytelling-challenge",
      title: "Data Storytelling Challenge",
      organizer: "Komunitas Data Kampus",
      category: CATEGORY.data,
      tingkat: "KAMPUS",
      mode: "ONLINE",
      region: null,
      location: null,
      tipePeserta: "INDIVIDU",
      teamSizeMin: null,
      teamSizeMax: null,
      fee: 0,
      prizePool: 3_000_000,
      posterUrl: "/img/lomba/cover-data.jpg",
      participantCount: 5,
      description: "Ubah data menjadi cerita visual dan jelaskan temuan utamanya.",
      requirements: "Mahasiswa aktif UPN “Veteran” Jakarta\nPeserta individu",
      benefits: ["Dataset latihan", "E-sertifikat peserta"],
      ...schedule(-8, 4, 18),
    }),
    item({
      slug: "kompetisi-debat-mahasiswa",
      title: "Kompetisi Debat Mahasiswa",
      organizer: "Forum Debat Mahasiswa",
      category: CATEGORY.debat,
      tingkat: "REGIONAL",
      mode: "OFFLINE",
      region: "JABODETABEK",
      location: "Depok",
      tipePeserta: "TIM",
      teamSizeMin: 3,
      teamSizeMax: 3,
      fee: 30_000,
      prizePool: 5_000_000,
      posterUrl: "/img/lomba/cover-debat.jpg",
      participantCount: 7,
      description: "Asah argumentasi dan kerja sama dalam kompetisi debat antarkampus.",
      requirements: "Mahasiswa aktif\nSatu tim berisi tepat tiga orang",
      benefits: ["Trofi untuk tiga tim terbaik", "Penghargaan pembicara terbaik"],
      ...schedule(-12, 2, 15),
    }),
    item({
      slug: "web-innovation-fest",
      title: "Web Innovation Fest",
      organizer: "Fakultas Ilmu Komputer UPNVJ",
      category: CATEGORY.web,
      tingkat: "NASIONAL",
      mode: "HYBRID",
      region: "JABODETABEK",
      location: "Jakarta",
      tipePeserta: "TIM",
      teamSizeMin: 2,
      teamSizeMax: 3,
      fee: 75_000,
      prizePool: 12_000_000,
      posterUrl: null,
      participantCount: 21,
      description:
        "Kembangkan aplikasi web yang membantu layanan publik. Penyisihan daring, final di kampus.",
      requirements:
        "Mahasiswa aktif D3, D4, atau S1\nKode sumber dikumpulkan lewat repositori publik",
      benefits: ["Domain dan hosting untuk finalis", "Kesempatan magang untuk tim juara"],
      ...schedule(-1, 30, 52),
    }),
    item({
      slug: "capture-the-flag-veteran",
      title: "Capture The Flag Veteran",
      organizer: "Komunitas Keamanan Siber UPNVJ",
      category: CATEGORY.siber,
      tingkat: "NASIONAL",
      mode: "ONLINE",
      region: null,
      location: null,
      tipePeserta: "TIM",
      teamSizeMin: 3,
      teamSizeMax: 3,
      fee: 100_000,
      prizePool: 20_000_000,
      posterUrl: null,
      participantCount: 34,
      description:
        "Pecahkan tantangan kriptografi, forensik, dan keamanan web dalam format jeopardy.",
      requirements: "Mahasiswa aktif\nDilarang menyerang infrastruktur panitia",
      benefits: ["Write-up resmi setelah lomba", "E-sertifikat peserta"],
      ...schedule(-40, -6, 8),
    }),
    item({
      slug: "poster-kampanye-digital",
      title: "Poster Kampanye Digital",
      organizer: "BEM Fakultas Ilmu Sosial dan Ilmu Politik",
      category: CATEGORY.grafis,
      tingkat: "KAMPUS",
      mode: "ONLINE",
      region: null,
      location: null,
      tipePeserta: "INDIVIDU",
      teamSizeMin: null,
      teamSizeMax: null,
      fee: 0,
      prizePool: 1_500_000,
      posterUrl: null,
      participantCount: 16,
      description: "Buat poster digital bertema literasi dan etika bermedia sosial.",
      requirements: "Mahasiswa aktif UPN “Veteran” Jakarta\nUkuran karya A3, format PNG atau PDF",
      benefits: ["Karya terpilih dipasang di area kampus"],
      ...schedule(-30, -3, 9),
    }),
    item({
      slug: "asean-startup-pitch",
      title: "ASEAN Startup Pitch",
      organizer: "Inkubator Bisnis Mahasiswa",
      category: CATEGORY.bisnis,
      tingkat: "INTERNASIONAL",
      mode: "HYBRID",
      region: "LUAR_JAWA",
      location: "Denpasar",
      tipePeserta: "TIM",
      teamSizeMin: 2,
      teamSizeMax: 5,
      fee: 150_000,
      prizePool: 25_000_000,
      posterUrl: null,
      participantCount: 6,
      description:
        "Presentasikan ide usaha rintisanmu di depan investor dan mentor dari Asia Tenggara.",
      requirements: "Mahasiswa aktif atau lulusan maksimal satu tahun\nPitch deck berbahasa Inggris",
      benefits: ["Pendampingan inkubasi tiga bulan untuk pemenang", "Jejaring investor"],
      ...schedule(-3, 45, 70),
    }),
  ];
}
