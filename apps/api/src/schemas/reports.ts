// Input laporan tim (FR-60 sampai FR-64).
import { z } from "zod";
import { pageQuery } from "./pagination.js";

const RANKS = ["JUARA_1", "JUARA_2", "JUARA_3", "HARAPAN", "FINALIS", "PESERTA"] as const;

// Formulir multipart: kind, stageName, dan rank sebagai teks; berkas di field "file".
export const reportForm = z
  .object({
    kind: z.enum(["REGISTERED", "STAGE", "RESULT"], { error: "Pilih jenis laporan" }),
    stageName: z.string().trim().max(100).default(""),
    rank: z.enum(RANKS, { error: "Pilih peringkat" }).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "STAGE" && value.stageName.length < 2) {
      ctx.addIssue({ code: "custom", path: ["stageName"], message: "Isi nama tahap, misalnya Penyisihan" });
    }
    if (value.kind === "RESULT" && !value.rank) {
      ctx.addIssue({ code: "custom", path: ["rank"], message: "Pilih peringkat" });
    }
  });

export const rejectReportInput = z.object({
  reason: z.string().trim().min(3, "Isi alasan singkat").max(200),
});

export const reportListQuery = pageQuery.extend({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  q: z.string().trim().max(100).optional(),
  kind: z.enum(["REGISTERED", "STAGE", "RESULT"]).optional(),
});

export const notificationQuery = pageQuery;
