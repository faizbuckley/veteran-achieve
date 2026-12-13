// Sesi Mentoring (PRD v0.11): direktori, dashboard mentor, pembelian, permintaan sesi, dan honor.
import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole, requireStudent } from "../middleware/auth.js";
import { badRequest, zodFields } from "../lib/errors.js";
import { pageQuery } from "../schemas/pagination.js";
import { getMentorPhoto } from "../services/mentor.js";
import { mentorProfileInput } from "../schemas/mentor.js";
import {
  TOPICS, acceptSession, activatePackage, addSlot, completeSession, getMentor, getMentoring, listMentors, setSessionMeetUrl,
  listPayouts, markPayoutPaid, mentorCancel, myMentorings, ownMentor, proposeSession, purchase,
  removeSlot, requestSession, respondProposal, reviewSession, setAvailability, setCompetitions, setNote,
  setProfile, setTopics, withdrawSession,
} from "../services/mentoring.js";
import { generateMeet } from "../services/calendar.js";
import { rateLimit } from "../middleware/rateLimit.js";

const id = z.string().min(1);
const dateInput = z.coerce.date({ error: "Tanggal tidak valid" });
const parse = <T extends z.ZodType>(schema: T, body: unknown): z.output<T> => {
  const res = schema.safeParse(body ?? {});
  if (!res.success) throw badRequest("Input tidak valid", zodFields(res.error));
  return res.data;
};

// Direktori publik (FR-24) dan dashboard mentor (FR-84). "/me" didaftarkan lebih dulu.
export const mentorRouter = Router();
mentorRouter.get("/me", requireAuth, requireRole("MENTOR"), async (req, res) => {
  res.json({ data: await ownMentor(req.user!.id) });
});
mentorRouter.put("/me/availability", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const body = parse(
    z
      .strictObject({
        weeklyQuota: z.coerce.number().int("Harus bilangan bulat").min(0).max(50).optional(),
        paused: z.boolean().optional(),
      })
      .refine((v) => v.weeklyQuota !== undefined || v.paused !== undefined, "Tidak ada yang diubah"),
    req.body,
  );
  res.json({ data: await setAvailability(req.user!.id, body) });
});
// Perusahaan dan peran mentor (FR-84). Dikirim hanya field yang diubah.
mentorRouter.patch("/me/profile", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const body = parse(mentorProfileInput, req.body);
  res.json({ data: await setProfile(req.user!.id, body) });
});
mentorRouter.put("/me/topics", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const topic = z.object({
    key: z.enum(TOPICS, { error: "Pilih topik dari daftar" }),
    note: z.string().trim().max(300).optional(),
  });
  const body = parse(z.object({ topic1: topic, topic2: topic }), req.body);
  res.json({ data: await setTopics(req.user!.id, body) });
});
mentorRouter.put("/me/competitions", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const body = parse(z.strictObject({ kegiatanIds: z.array(id).max(50) }), req.body);
  res.json({ data: await setCompetitions(req.user!.id, body.kegiatanIds) });
});
mentorRouter.post("/me/slots", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const body = parse(z.strictObject({ startsAt: dateInput }), req.body);
  if (body.startsAt.getTime() <= Date.now()) throw badRequest("Input tidak valid", { startsAt: "Harus di masa depan" });
  res.status(201).json({ data: await addSlot(req.user!.id, body.startsAt) });
});
mentorRouter.delete("/me/slots/:id", requireAuth, requireRole("MENTOR"), async (req, res) => {
  await removeSlot(req.user!.id, String(req.params.id));
  res.status(204).end();
});
mentorRouter.get("/", async (req, res) => {
  const query = parse(
    pageQuery.extend({
      kegiatanId: id.optional(),
      tier: z.enum(["BUDDY", "ACE", "VETERAN"]).optional(),
    }),
    req.query,
  );
  res.json(await listMentors(query));
});
mentorRouter.get("/:id", async (req, res) => {
  res.json({ data: await getMentor(String(req.params.id)) });
});

// Foto publik mentor, dipakai sebagai avatarUrl. Hanya dari pengajuan yang sudah disetujui.
mentorRouter.get("/:id/photo", async (req, res) => {
  const file = await getMentorPhoto(String(req.params.id));
  res.setHeader("content-type", file.mime);
  res.setHeader("cache-control", "public, max-age=3600");
  res.send(Buffer.from(file.data));
});

// Tanggapan mentor atas permintaan sesi (FR-80).
export const mentorSessionRouter = Router();
mentorSessionRouter.use(requireAuth, requireRole("MENTOR"));
mentorSessionRouter.post("/:id/accept", async (req, res) => {
  const body = parse(z.object({ meetUrl: z.url().max(300).optional() }), req.body);
  res.json({ data: await acceptSession(String(req.params.id), req.user!.id, body.meetUrl) });
});
mentorSessionRouter.put("/:id/meet-url", async (req, res) => {
  const body = parse(z.strictObject({ meetUrl: z.url().max(300) }), req.body);
  res.json({ data: await setSessionMeetUrl(String(req.params.id), req.user!.id, body.meetUrl) });
});
// Link Meet otomatis dari Google Calendar mentor (FR-26).
mentorSessionRouter.post("/:id/generate-meet", rateLimit(20), async (req, res) => {
  res.json({ data: await generateMeet(String(req.params.id), req.user!.id) });
});
mentorSessionRouter.post("/:id/propose", async (req, res) => {
  const body = parse(z.strictObject({ slotId: id }), req.body);
  res.json({ data: await proposeSession(String(req.params.id), req.user!.id, body.slotId) });
});
mentorSessionRouter.post("/:id/cancel", async (req, res) => {
  const body = parse(z.object({ reason: z.string().trim().max(300).optional() }), req.body);
  await mentorCancel(String(req.params.id), req.user!.id, body.reason);
  res.status(204).end();
});
mentorSessionRouter.post("/:id/complete", async (req, res) => {
  const body = parse(z.strictObject({ attended: z.boolean() }), req.body);
  res.json({ data: await completeSession(String(req.params.id), req.user!.id, body.attended) });
});

// Pembeli: beli paket, catatan, permintaan sesi, dan tanggapan usulan (FR-25, FR-83).
export const mentoringRouter = Router();
mentoringRouter.use(requireAuth, requireStudent);
mentoringRouter.post("/", async (req, res) => {
  const body = parse(z.strictObject({ mentorId: id, lobbyId: id.optional() }), req.body);
  res.status(201).json({ data: await purchase(req.user!.id, body) });
});
mentoringRouter.get("/", async (req, res) => {
  res.json({ data: await myMentorings(req.user!.id) });
});
mentoringRouter.get("/:id", async (req, res) => {
  res.json({ data: await getMentoring(String(req.params.id), req.user!.id, req.user!.roles.includes("ADMIN")) });
});
mentoringRouter.put("/:id/note", async (req, res) => {
  const body = parse(z.strictObject({ note: z.string().trim().max(2000) }), req.body);
  res.json({ data: await setNote(String(req.params.id), req.user!.id, body.note) });
});
mentoringRouter.post("/:id/sessions", async (req, res) => {
  const body = parse(z.strictObject({ stage: z.enum(["IDE", "REVIEW"]), slotId: id }), req.body);
  res.status(201).json({ data: await requestSession(String(req.params.id), req.user!.id, body.stage, body.slotId) });
});

export const mentoringSessionRouter = Router();
mentoringSessionRouter.use(requireAuth, requireStudent);
mentoringSessionRouter.post("/:id/proposal", async (req, res) => {
  const body = parse(z.strictObject({ accept: z.boolean() }), req.body);
  res.json({ data: await respondProposal(String(req.params.id), req.user!.id, body.accept) });
});
mentoringSessionRouter.post("/:id/withdraw", async (req, res) => {
  await withdrawSession(String(req.params.id), req.user!.id);
  res.status(204).end();
});
mentoringSessionRouter.post("/:id/review", async (req, res) => {
  const body = parse(
    z.strictObject({
      rating: z.coerce.number().int("Harus bilangan bulat").min(1, "Nilai 1 sampai 5").max(5, "Nilai 1 sampai 5"),
      review: z.string().trim().max(1000).optional(),
    }),
    req.body,
  );
  res.json({ data: await reviewSession(String(req.params.id), req.user!.id, body.rating, body.review) });
});

// Admin: aktivasi paket sementara, dan rekap honor mingguan (FR-36, FR-67).
export const adminMentoringRouter = Router();
adminMentoringRouter.use(requireAuth, requireRole("ADMIN"));
adminMentoringRouter.post("/:id/activate", async (req, res) => {
  res.json({ data: await activatePackage(String(req.params.id)) });
});

export const adminPayoutRouter = Router();
adminPayoutRouter.use(requireAuth, requireRole("ADMIN"));
adminPayoutRouter.get("/", async (req, res) => {
  const status = req.query.status === "SUDAH_DIBAYAR" || req.query.status === "BELUM_DIBAYAR" ? req.query.status : undefined;
  res.json({ data: await listPayouts(status) });
});
adminPayoutRouter.post("/:id/paid", async (req, res) => {
  res.json({ data: await markPayoutPaid(String(req.params.id)) });
});
