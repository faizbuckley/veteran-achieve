// Pendaftaran mentor dari publik (FR-23). Boleh tanpa login, atau dengan login bagi mahasiswa UPNVJ.
import { existsSync } from "node:fs";
import path from "node:path";
import { Router } from "express";
import { zodFields, badRequest } from "../lib/errors.js";
import { absoluteKey, uploadMiddleware } from "../lib/uploads.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { mentorApplicationInput, approveInput, rejectInput, mentorPatchInput, applicationListQuery } from "../schemas/mentor.js";
import {
  applicationFileKey, approveApplication, createApplication, fileErrors, getApplication,
  listApplications, rejectApplication, updateMentor, type Files,
} from "../services/mentor.js";

export const mentorRouter = Router();
export const adminMentorApplicationRouter = Router();
export const adminMentorRouter = Router();

const readFiles = (req: { files?: unknown }): Files => {
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[] | undefined>;
  return { photo: files.photo?.[0], cv: files.cv?.[0], proof: files.proof?.[0] };
};

// Batas per IP per menit; cukup untuk demo, mencegah pengiriman massal.
mentorRouter.post("/", rateLimit(60), optionalAuth, uploadMiddleware, async (req, res) => {
  const parsed = mentorApplicationInput.safeParse(req.body ?? {});
  const files = readFiles(req);
  const proofLink = parsed.success ? parsed.data.proofLink : String(req.body?.proofLink ?? "").trim();
  const errors = {
    ...(parsed.success ? {} : zodFields(parsed.error)),
    ...fileErrors(files, proofLink),
  };
  if (!parsed.success || Object.keys(errors).length > 0) {
    throw badRequest("Input tidak valid", errors);
  }
  const created = await createApplication(parsed.data, files, req.user?.id ?? null);
  res.status(201).json({ data: created });
});

// Semua route admin: peran ADMIN dicek di setiap request.
adminMentorApplicationRouter.use(requireAuth, requireRole("ADMIN"));

adminMentorApplicationRouter.get("/", async (req, res) => {
  res.json(await listApplications(applicationListQuery.parse(req.query)));
});

adminMentorApplicationRouter.get("/:id", async (req, res) => {
  res.json({ data: await getApplication(String(req.params.id)) });
});

// Berkas hanya lewat route ini; kunci diambil dari database, bukan dari URL.
adminMentorApplicationRouter.get("/:id/files/:kind", async (req, res) => {
  const kind = String(req.params.kind);
  if (kind !== "photo" && kind !== "cv" && kind !== "proof") {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Jenis berkas tidak dikenal" } });
  }
  const key = await applicationFileKey(String(req.params.id), kind);
  const abs = absoluteKey(key);
  if (!existsSync(abs)) {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Berkas tidak ditemukan di server" } });
  }
  await res.sendFile(path.resolve(abs), { dotfiles: "deny" });
});

adminMentorApplicationRouter.post("/:id/approve", async (req, res) => {
  const input = approveInput.parse(req.body ?? {});
  res.json({ data: await approveApplication(String(req.params.id), input) });
});

adminMentorApplicationRouter.post("/:id/reject", async (req, res) => {
  const { reason } = rejectInput.parse(req.body ?? {});
  res.json({ data: await rejectApplication(String(req.params.id), reason) });
});

adminMentorRouter.use(requireAuth, requireRole("ADMIN"));

// FR-70: tier dan kuota mentor bisa diubah admin kapan saja.
adminMentorRouter.patch("/:id", async (req, res) => {
  const patch = mentorPatchInput.parse(req.body ?? {});
  res.json({ data: await updateMentor(String(req.params.id), patch) });
});
