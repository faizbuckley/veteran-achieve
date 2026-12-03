// Mentoring Lomba: direktori mentor, dashboard mentor, paket, booking, ulasan, dan honor.
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { competitionsInput, mentorListQuery, priceInput, reviewInput, sessionInput, slotInput } from "../schemas/mentoring.js";
import {
  activatePackage, addSlot, bookSession, getMentor, honorList, listMentors, markHonorPaid,
  cancelSession, ownMentor, removeSlot, reviewSession, setCompetitions, setVeteranPrice,
} from "../services/mentoring.js";

// Direktori publik (FR-24). Rute "/me" didaftarkan lebih dulu agar tidak tertangkap ":id".
export const mentorRouter = Router();
mentorRouter.get("/me", requireAuth, requireRole("MENTOR"), async (req, res) => {
  res.json({ data: await ownMentor(req.user!.id) });
});
mentorRouter.put("/me/competitions", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const { kegiatanIds } = competitionsInput.parse(req.body ?? {});
  res.json({ data: await setCompetitions(req.user!.id, kegiatanIds) });
});
mentorRouter.post("/me/slots", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const { startsAt, endsAt } = slotInput.parse(req.body ?? {});
  res.status(201).json({ data: await addSlot(req.user!.id, startsAt, endsAt) });
});
mentorRouter.delete("/me/slots/:id", requireAuth, requireRole("MENTOR"), async (req, res) => {
  await removeSlot(req.user!.id, String(req.params.id));
  res.status(204).end();
});
mentorRouter.put("/me/price", requireAuth, requireRole("MENTOR"), async (req, res) => {
  const { price } = priceInput.parse(req.body ?? {});
  res.json({ data: await setVeteranPrice(req.user!.id, price) });
});
mentorRouter.get("/", async (req, res) => {
  res.json(await listMentors(mentorListQuery.parse(req.query)));
});
mentorRouter.get("/:id", async (req, res) => {
  res.json({ data: await getMentor(String(req.params.id)) });
});

// Booking sesi oleh tim (FR-25, FR-73).
export const mentoringRouter = Router();
mentoringRouter.use(requireAuth);
mentoringRouter.post("/:id/sessions", async (req, res) => {
  const { stage, slotId } = sessionInput.parse(req.body ?? {});
  res.status(201).json({ data: await bookSession(String(req.params.id), req.user!.id, stage, slotId) });
});

// Ulasan sesi oleh anggota tim (FR-27).
export const mentoringSessionRouter = Router();
mentoringSessionRouter.use(requireAuth);
mentoringSessionRouter.post("/:id/review", async (req, res) => {
  const { rating, review } = reviewInput.parse(req.body ?? {});
  res.json({ data: await reviewSession(String(req.params.id), req.user!.id, rating, review) });
});

// FR-28: pembatalan sesi oleh tim atau mentor sebelum jadwal.
mentoringSessionRouter.post("/:id/cancel", async (req, res) => {
  await cancelSession(String(req.params.id), req.user!.id);
  res.status(204).end();
});

// Admin: aktivasi paket (sementara, sampai pembayaran dibangun) dan honor mentor (FR-36, FR-67).
export const adminMentoringRouter = Router();
adminMentoringRouter.use(requireAuth, requireRole("ADMIN"));
adminMentoringRouter.post("/:id/activate", async (req, res) => {
  res.json({ data: await activatePackage(String(req.params.id)) });
});

export const adminHonorRouter = Router();
adminHonorRouter.use(requireAuth, requireRole("ADMIN"));
adminHonorRouter.get("/", async (_req, res) => {
  res.json({ data: await honorList() });
});
adminHonorRouter.post("/:id/paid", async (req, res) => {
  res.json({ data: await markHonorPaid(String(req.params.id)) });
});
