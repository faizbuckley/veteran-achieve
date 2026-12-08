// Pengajuan lomba dari publik (FR-78). Tanpa login; dilindungi captcha dan batas kiriman.
import { Router } from "express";
import { badRequest, zodFields } from "../lib/errors.js";
import { verifyCaptcha } from "../lib/captcha.js";
import { posterUploadMiddleware } from "../lib/uploads.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { submissionInput, type SubmissionInput } from "../schemas/submission.js";
import {
  confirmSubmission, createSubmission, getResubmitDraft, resubmit, type PosterFile,
} from "../services/submission.js";

export const submissionRouter = Router();

// Data formulir dikirim sebagai field "data" berisi JSON, karena cabang berupa daftar bertingkat.
function readData(raw: unknown): unknown {
  if (typeof raw !== "string") throw badRequest("Input tidak valid", { data: "Data formulir wajib diisi" });
  try {
    return JSON.parse(raw);
  } catch {
    throw badRequest("Input tidak valid", { data: "Data formulir tidak bisa dibaca" });
  }
}

// Captcha, data, dan poster diperiksa di sini; isi lomba dan batas email di service.
async function readSubmission(req: {
  body?: Record<string, unknown>;
  ip?: string;
  files?: unknown;
}): Promise<{ data: SubmissionInput; poster: PosterFile | undefined }> {
  const captchaToken = String(req.body?.captchaToken ?? "");
  if (!(await verifyCaptcha(captchaToken, req.ip))) {
    throw badRequest("Captcha tidak valid", { captchaToken: "Selesaikan captcha lalu coba lagi" });
  }
  const parsed = submissionInput.safeParse(readData(req.body?.data));
  if (!parsed.success) throw badRequest("Input tidak valid", zodFields(parsed.error));
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[] | undefined>;
  return { data: parsed.data, poster: files.poster?.[0] };
}

// Batas per IP per jam (FR-78). Batas per email kerja dicek di service.
submissionRouter.post("/", rateLimit(10, 60 * 60_000), posterUploadMiddleware, async (req, res) => {
  const { data, poster } = await readSubmission(req);
  const created = await createSubmission(data, poster, req.ip);
  res.status(201).json({ data: created });
});

submissionRouter.get("/confirm/:token", async (req, res) => {
  res.json({ data: await confirmSubmission(String(req.params.token)) });
});

submissionRouter.get("/resubmit/:token", async (req, res) => {
  res.json({ data: await getResubmitDraft(String(req.params.token)) });
});

submissionRouter.post("/resubmit/:token", rateLimit(10, 60 * 60_000), posterUploadMiddleware, async (req, res) => {
  const { data, poster } = await readSubmission(req);
  const created = await resubmit(String(req.params.token), data, poster, req.ip);
  res.status(201).json({ data: created });
});
