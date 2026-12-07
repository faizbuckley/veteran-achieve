import { Prisma } from "@prisma/client";
import { z } from "zod";

const mode = z.enum(["ONLINE", "OFFLINE", "HYBRID"]);
const tingkat = z.enum(["KAMPUS", "REGIONAL", "NASIONAL", "INTERNASIONAL"]);
const tipePeserta = z.enum(["INDIVIDU", "TIM"]);
const region = z.enum(["JABODETABEK", "JAWA", "LUAR_JAWA"]);

// Batas Int PostgreSQL (2^31 - 1) dibulatkan; angka lebih besar jadi 500 bila lolos validasi.
const MAX_RUPIAH = 2_000_000_000;

// Isian form yang dikosongkan dikirim sebagai "" atau null. z.coerce mengubahnya menjadi 0
// atau tahun 1970, jadi dianggap belum diisi sebelum divalidasi.
const blank = (empty: null | undefined) => (value: unknown) =>
  (typeof value === "string" && value.trim() === "") || value === null ? empty : value;

// Hanya http/https: link ini diklik pengguna.
const webUrl = z.url({ protocol: /^https?$/, error: "URL tidak valid" }).max(500);

// Hanya teks ISO (dengan atau tanpa jam) atau Date. Angka, boolean, dan teks bebas seperti
// "12/31/2026" ditolak: z.coerce.date menerimanya sebagai 1970 atau tanggal menurut zona server.
const requiredDate = z.preprocess(
  blank(undefined),
  z
    .union([z.iso.datetime({ offset: true, local: true }), z.iso.date(), z.date()], {
      error: "Tanggal tidak valid",
    })
    .pipe(z.coerce.date()),
);

// Boolean tidak boleh lolos sebagai angka (z.coerce mengubah true menjadi 1).
const rupiah = z.preprocess(
  (value) => (typeof value === "boolean" ? Number.NaN : value),
  z.coerce.number().int().min(0, "Tidak boleh negatif").max(MAX_RUPIAH, "Terlalu besar"),
);

const common = {
  title: z.string().trim().min(3, "Minimal 3 karakter").max(150),
  organizer: z.string().trim().min(2, "Minimal 2 karakter").max(120),
  description: z.string().trim().min(10, "Minimal 10 karakter").max(5000),
  mode,
  fee: rupiah.default(0),
  registerUrl: webUrl,
  posterUrl: webUrl.nullish(),
};

const timelineRow = z.strictObject({
  label: z.string().trim().min(2, "Minimal 2 karakter").max(80),
  date: requiredDate,
});

export const lombaSchema = z
  .strictObject({
    jenis: z.literal("LOMBA"),
    ...common,
    categoryId: z.coerce.number().int().positive("Pilih kategori"),
    tingkat,
    registrationOpenAt: requiredDate,
    deadline: requiredDate,
    announcementAt: requiredDate,
    tipePeserta,
    teamSizeMin: z.coerce.number().int().nullish(),
    teamSizeMax: z.coerce.number().int().nullish(),
    region: z.preprocess(blank(null), region.nullish()),
    requirements: z.string({ error: "Wajib diisi" }).trim().min(1, "Wajib diisi").max(2000),
    timeline: z.preprocess(
      (value) => (value === null ? [] : value),
      z.array(timelineRow).max(10, "Maksimal 10 baris").default([]),
    ),
    guidebookUrl: z.preprocess(blank(null), webUrl.nullish()),
    prizePool: z.preprocess(blank(null), rupiah.nullish()),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (!(v.registrationOpenAt < v.deadline)) {
      issue("registrationOpenAt", "Harus sebelum tanggal tutup pendaftaran");
    }
    if (!(v.announcementAt > v.deadline)) {
      issue("announcementAt", "Harus sesudah tanggal tutup pendaftaran");
    }
    if (v.mode !== "ONLINE" && !v.region) {
      issue("region", "Wajib diisi untuk lomba offline atau hybrid");
    }
    if (v.tipePeserta === "TIM") {
      const { teamSizeMin: min, teamSizeMax: max } = v;
      if (max == null || max < 2 || max > 20) issue("teamSizeMax", "Wajib diisi untuk lomba tim (2-20)");
      if (min == null || min < 2 || (max != null && min > max)) {
        issue("teamSizeMin", "Isi 2 sampai batas maksimal untuk lomba tim");
      }
    }
  });

export const seminarSchema = z.strictObject({
  jenis: z.literal("SEMINAR"),
  ...common,
  startsAt: requiredDate,
  location: z.string().trim().min(2).max(200),
  speaker: z.string().trim().max(200).nullish(),
});

export const kegiatanInput = z.discriminatedUnion("jenis", [lombaSchema, seminarSchema]);
export type KegiatanInput = z.infer<typeof kegiatanInput>;

export const publishInput = z.strictObject({ published: z.boolean() });

export const listQuery = z.object({
  jenis: z.enum(["LOMBA", "SEMINAR"]).default("LOMBA"),
  q: z.string().trim().max(100).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  tingkat: tingkat.optional(),
  mode: mode.optional(),
  region: region.optional(),
  tipePeserta: tipePeserta.optional(),
  fee: z.enum(["free", "paid"]).optional(),
  deadlineBefore: z.coerce.date().optional(),
  sort: z.enum(["deadline", "newest"]).default("deadline"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const adminListQuery = z.object({
  jenis: z.enum(["LOMBA", "SEMINAR"]).optional(),
  published: z.enum(["true", "false"]).optional(),
  // AKTIF: tayang dan belum lewat. DRAF: belum tayang dan belum lewat. SELESAI: sudah lewat.
  status: z.enum(["AKTIF", "DRAF", "SELESAI"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// Kolom yang boleh diisi per jenis; sisanya dipaksa null supaya data tidak tercampur.
const LOMBA_ONLY = [
  "categoryId", "tingkat", "registrationOpenAt", "deadline", "announcementAt", "tipePeserta",
  "teamSizeMin", "teamSizeMax", "region", "requirements", "timeline", "guidebookUrl", "prizePool",
] as const;
const SEMINAR_ONLY = ["startsAt", "location", "speaker"] as const;

export function toDbData(input: KegiatanInput) {
  const base = {
    title: input.title,
    organizer: input.organizer,
    description: input.description,
    mode: input.mode,
    fee: input.fee,
    registerUrl: input.registerUrl,
    posterUrl: input.posterUrl ?? null,
  };

  if (input.jenis === "LOMBA") {
    const tim = input.tipePeserta === "TIM";
    return {
      ...base,
      jenis: "LOMBA" as const,
      categoryId: input.categoryId,
      tingkat: input.tingkat,
      registrationOpenAt: input.registrationOpenAt,
      deadline: input.deadline,
      announcementAt: input.announcementAt,
      tipePeserta: input.tipePeserta,
      teamSizeMin: tim ? input.teamSizeMin! : null,
      teamSizeMax: tim ? input.teamSizeMax! : null,
      region: input.mode === "ONLINE" ? null : input.region!,
      requirements: input.requirements,
      timeline: input.timeline.map((row) => ({ label: row.label, date: row.date.toISOString() })),
      guidebookUrl: input.guidebookUrl ?? null,
      prizePool: input.prizePool ?? null,
      speaker: null,
      location: null,
      startsAt: null,
      // Lomba tayang sampai deadline
      visibleUntil: input.deadline,
    };
  }

  return {
    ...base,
    jenis: "SEMINAR" as const,
    categoryId: null,
    tingkat: null,
    registrationOpenAt: null,
    deadline: null,
    announcementAt: null,
    tipePeserta: null,
    teamSizeMin: null,
    teamSizeMax: null,
    region: null,
    requirements: null,
    timeline: Prisma.DbNull,
    guidebookUrl: null,
    prizePool: null,
    speaker: input.speaker ?? null,
    location: input.location,
    startsAt: input.startsAt,
    // Seminar tayang sampai waktu mulai
    visibleUntil: input.startsAt,
  };
}

// Dipakai untuk PATCH: ambil kolom yang relevan dari record lama agar bisa digabung lalu divalidasi ulang.
export function pickEditable(record: Record<string, unknown> & { jenis: "LOMBA" | "SEMINAR" }) {
  const keys = [
    "jenis", "title", "organizer", "description", "mode", "fee", "registerUrl", "posterUrl",
    ...(record.jenis === "LOMBA" ? LOMBA_ONLY : SEMINAR_ONLY),
  ];
  return Object.fromEntries(keys.map((k) => [k, record[k]]));
}
