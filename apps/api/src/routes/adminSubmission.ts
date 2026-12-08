// Tinjauan pengajuan lomba oleh admin (FR-36, FR-78).
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { approveInput, rejectInput, submissionListQuery } from "../schemas/submission.js";
import { approveSubmission, getSubmission, listSubmissions, rejectSubmission } from "../services/submission.js";

export const adminSubmissionRouter = Router();

adminSubmissionRouter.use(requireAuth, requireRole("ADMIN"));

adminSubmissionRouter.get("/", async (req, res) => {
  res.json(await listSubmissions(submissionListQuery.parse(req.query)));
});

adminSubmissionRouter.get("/:id", async (req, res) => {
  res.json({ data: await getSubmission(String(req.params.id)) });
});

adminSubmissionRouter.post("/:id/approve", async (req, res) => {
  const { categoryId } = approveInput.parse(req.body ?? {});
  res.json({ data: await approveSubmission(String(req.params.id), req.user!.id, categoryId) });
});

adminSubmissionRouter.post("/:id/reject", async (req, res) => {
  const { reason } = rejectInput.parse(req.body ?? {});
  res.json({ data: await rejectSubmission(String(req.params.id), req.user!.id, reason) });
});
