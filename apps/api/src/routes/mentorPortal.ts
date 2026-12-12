// Halaman mentor di luar dashboard (FR-65, FR-67, FR-75, FR-80): permintaan, riwayat, honor, lomba, profil.
import { Router } from "express";
import { z } from "zod";
import { badRequest, zodFields } from "../lib/errors.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  addMentorCompetition, mentorCompetitions, mentorHistory, mentorHonor, mentorProfile, mentorRequests,
  removeMentorCompetition, updateMentorProfile,
} from "../services/mentorPortal.js";

const parse = <T extends z.ZodType>(schema: T, body: unknown): z.output<T> => {
  const res = schema.safeParse(body ?? {});
  if (!res.success) throw badRequest("Input tidak valid", zodFields(res.error));
  return res.data;
};

const isHttps = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname.length > 1;
  } catch {
    return false;
  }
};

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} minimal ${min} karakter`).max(max, `${label} maksimal ${max} karakter`);

export const profilePatch = z
  .strictObject({
    name: text(2, 100, "Nama"),
    bio: text(10, 200, "Bio"),
    expertise: z
      .array(text(2, 40, "Nama bidang"))
      .min(1, "Pilih minimal satu bidang")
      .max(7, "Pilih maksimal 7 bidang"),
    meetUrl: z.string().trim().max(300).refine(isHttps, "Isi tautan https, mis. https://meet.google.com/abc-defg-hij"),
    bankName: text(2, 60, "Nama bank atau e-wallet"),
    bankAccountNo: z
      .string()
      .trim()
      .regex(/^\d{5,30}$/, "Nomor rekening hanya angka, 5 sampai 30 digit"),
    bankAccountHolder: text(2, 100, "Nama pemilik"),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Tidak ada yang diubah");

export const mentorPortalRouter = Router();
mentorPortalRouter.use(requireAuth, requireRole("MENTOR"));

mentorPortalRouter.get("/requests", async (req, res) => {
  res.json({ data: await mentorRequests(req.user!.id) });
});
mentorPortalRouter.get("/sessions", async (req, res) => {
  res.json({ data: await mentorHistory(req.user!.id) });
});
mentorPortalRouter.get("/honor", async (req, res) => {
  res.json({ data: await mentorHonor(req.user!.id) });
});
mentorPortalRouter.get("/competitions", async (req, res) => {
  res.json({ data: await mentorCompetitions(req.user!.id) });
});
mentorPortalRouter.post("/competitions/:kegiatanId", async (req, res) => {
  res.status(201).json({ data: await addMentorCompetition(req.user!.id, String(req.params.kegiatanId)) });
});
mentorPortalRouter.delete("/competitions/:kegiatanId", async (req, res) => {
  await removeMentorCompetition(req.user!.id, String(req.params.kegiatanId));
  res.status(204).end();
});
mentorPortalRouter.get("/profile", async (req, res) => {
  res.json({ data: await mentorProfile(req.user!.id) });
});
mentorPortalRouter.patch("/profile", async (req, res) => {
  res.json({ data: await updateMentorProfile(req.user!.id, parse(profilePatch, req.body)) });
});
