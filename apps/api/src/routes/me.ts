import { Router } from "express";
import { requireAuth, requireStudent } from "../middleware/auth.js";
import { profileInput } from "../schemas/profile.js";
import { getMe, updateProfile } from "../services/profile.js";
import { deleteAccount } from "../services/account.js";
import { listBookmarks } from "../services/bookmark.js";
import { pageQuery } from "../schemas/pagination.js";
import { expireLobbies, expireRequests } from "../services/lobby-core.js";
import { myLobbies } from "../services/lobby-view.js";
import { clearSessionCookie } from "../lib/jwt.js";
import { listNotifications, markAllRead, markRead, refreshDeadlineReminders, refreshLobbyReminders } from "../services/notify.js";
import { myCompetitions } from "../services/reports.js";
import { mySessions } from "../services/mentoring.js";

export const meRouter = Router();
meRouter.use(requireAuth);

meRouter.get("/", async (req, res) => {
  res.json({ data: await getMe(req.user!.id) });
});

meRouter.get("/bookmarks", requireStudent, async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  res.json(await listBookmarks(req.user!.id, page, limit));
});

meRouter.get("/lobbies", requireStudent, async (req, res) => {
  const { page, limit } = pageQuery.parse(req.query);
  await expireLobbies();
  await expireRequests();
  res.json(await myLobbies(req.user!.id, page, limit));
});

meRouter.get("/notifications", async (req, res) => {
  await refreshDeadlineReminders(req.user!.id);
  await refreshLobbyReminders(req.user!.id);
  const { page, limit } = pageQuery.parse(req.query);
  res.json(await listNotifications(req.user!.id, page, limit));
});

meRouter.post("/notifications/read-all", async (req, res) => {
  await markAllRead(req.user!.id);
  res.status(204).end();
});

meRouter.post("/notifications/:id/read", async (req, res) => {
  await markRead(req.user!.id, String(req.params.id));
  res.status(204).end();
});

// FR-60: Lomba Saya (berjalan dan selesai).
meRouter.get("/competitions", requireStudent, async (req, res) => {
  res.json({ data: await myCompetitions(req.user!.id) });
});

// FR-26: sesi mentoring tim saya, dengan link meeting.
meRouter.get("/sessions", requireStudent, async (req, res) => {
  res.json({ data: await mySessions(req.user!.id) });
});

meRouter.delete("/", async (req, res) => {
  await deleteAccount(req.user!.id);
  clearSessionCookie(res);
  res.status(204).end();
});

meRouter.patch("/profile", async (req, res) => {
  const input = profileInput.parse(req.body);
  await updateProfile(req.user!.id, input);
  res.json({ data: await getMe(req.user!.id) });
});
