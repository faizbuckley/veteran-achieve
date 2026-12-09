// Route Panel Admin yang tidak punya rumah lain: overview, daftar mentor, pengguna, dan transaksi.
import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { pageQuery } from "../schemas/pagination.js";
import {
  getTransaction, listMentors, listTransactions, listUsers, setAdminRole,
} from "../services/admin.js";
import { OVERVIEW_PERIODS, overview } from "../services/adminOverview.js";

const q = z.string().trim().max(100).optional();

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/overview", async (req, res) => {
  const { period } = z.object({ period: z.enum(OVERVIEW_PERIODS).default("month") }).parse(req.query);
  res.json({ data: await overview(period) });
});

adminRouter.get("/mentors", async (req, res) => {
  const query = pageQuery
    .extend({
      q,
      tier: z.enum(["BUDDY", "ACE", "VETERAN"]).optional(),
      active: z.enum(["true", "false"]).optional(),
    })
    .parse(req.query);
  res.json(
    await listMentors({
      ...query,
      active: query.active === undefined ? undefined : query.active === "true",
    }),
  );
});

adminRouter.get("/users", async (req, res) => {
  const query = pageQuery.extend({ q, role: z.enum(["PARTICIPANT", "MENTOR", "ADMIN"]).optional() }).parse(req.query);
  res.json(await listUsers(query));
});

adminRouter.put("/users/:id/admin", async (req, res) => {
  const { admin } = z.strictObject({ admin: z.boolean() }).parse(req.body ?? {});
  res.json({ data: await setAdminRole(req.user!.id, String(req.params.id), admin) });
});

adminRouter.get("/transactions", async (req, res) => {
  const query = pageQuery
    .extend({ q, status: z.enum(["PENDING", "PAID", "FAILED", "EXPIRED"]).optional() })
    .parse(req.query);
  res.json(await listTransactions(query));
});

adminRouter.get("/transactions/:orderId", async (req, res) => {
  res.json({ data: await getTransaction(String(req.params.orderId)) });
});
