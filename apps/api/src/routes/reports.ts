// Laporan tim: berkas (anggota tim dan admin), dan verifikasi hasil akhir oleh admin (FR-64).
import { Router } from "express";
import { requireAuth, requireRole, requireStudent } from "../middleware/auth.js";
import { rejectReportInput, reportListQuery } from "../schemas/reports.js";
import { approveReport, listReports, rejectReport, reportFile } from "../services/reports.js";

export const reportRouter = Router();
reportRouter.use(requireAuth, requireStudent);

reportRouter.get("/:id/file", async (req, res) => {
  const file = await reportFile(String(req.params.id), req.user!.id, req.user!.roles.includes("ADMIN"));
  res.setHeader("Content-Type", file.mime);
  res.setHeader("Content-Length", String(file.data.length));
  res.setHeader("Content-Disposition", "inline");
  res.send(Buffer.from(file.data));
});

export const adminReportRouter = Router();
adminReportRouter.use(requireAuth, requireRole("ADMIN"));

adminReportRouter.get("/", async (req, res) => {
  res.json(await listReports(reportListQuery.parse(req.query)));
});

adminReportRouter.post("/:id/approve", async (req, res) => {
  res.json({ data: await approveReport(String(req.params.id)) });
});

adminReportRouter.post("/:id/reject", async (req, res) => {
  const { reason } = rejectReportInput.parse(req.body ?? {});
  res.json({ data: await rejectReport(String(req.params.id), reason) });
});
