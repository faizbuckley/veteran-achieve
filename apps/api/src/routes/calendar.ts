// Izin Google Calendar untuk mentor (incremental consent) dan pemutusannya (FR-26).
import { Router } from "express";
import { randomBytes } from "node:crypto";
import { env } from "../lib/env.js";
import { calendarAuthUrl, CalendarConsentError, exchangeCalendarCode } from "../lib/googleCalendar.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { calendarStatus, disconnectCalendar, saveCalendar } from "../services/calendar.js";
import { safeReturnTo } from "./auth.js";

const STATE_COOKIE = "va_cal_state";
const RETURN_COOKIE = "va_cal_return";
const flowCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/api/auth/google/calendar",
  maxAge: 10 * 60 * 1000,
};

/** Kembali ke halaman web dengan ?calendar=<hasil>, hash dipertahankan. */
function backTo(returnTo: string, result: string) {
  const [path, hash] = returnTo.split("#");
  const sep = path.includes("?") ? "&" : "?";
  return `${env.WEB_ORIGIN}${path}${sep}calendar=${encodeURIComponent(result)}${hash ? `#${hash}` : ""}`;
}

export const calendarAuthRouter = Router();
calendarAuthRouter.use(requireAuth, requireRole("MENTOR"));

calendarAuthRouter.get("/", rateLimit(20), async (req, res) => {
  const state = randomBytes(24).toString("hex");
  res.cookie(STATE_COOKIE, state, flowCookie);
  res.cookie(RETURN_COOKIE, safeReturnTo(req.query.returnTo ?? "/mentor"), flowCookie);
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { email: true } });
  res.redirect(calendarAuthUrl(state, user?.email));
});

calendarAuthRouter.get("/callback", rateLimit(20), async (req, res) => {
  const expected = req.cookies?.[STATE_COOKIE];
  const returnTo = safeReturnTo(req.cookies?.[RETURN_COOKIE] ?? "/mentor");
  res.clearCookie(STATE_COOKIE, { path: flowCookie.path });
  res.clearCookie(RETURN_COOKIE, { path: flowCookie.path });
  try {
    if (req.query.error) return res.redirect(backTo(returnTo, "denied"));
    const { code, state } = req.query;
    if (typeof code !== "string" || typeof state !== "string" || !expected || state !== expected) {
      return res.redirect(backTo(returnTo, "state_mismatch"));
    }
    const { refreshToken, email } = await exchangeCalendarCode(code);
    await saveCalendar(req.user!.id, email, refreshToken);
    res.redirect(backTo(returnTo, "connected"));
  } catch (err) {
    if (err instanceof CalendarConsentError) return res.redirect(backTo(returnTo, err.message));
    console.error("Sambungan Google Calendar gagal:", err);
    res.redirect(backTo(returnTo, "failed"));
  }
});

// GET dan DELETE /mentors/me/calendar
export const mentorCalendarRouter = Router();
mentorCalendarRouter.use(requireAuth, requireRole("MENTOR"));
mentorCalendarRouter.get("/", async (req, res) => {
  const mentor = await prisma.mentor.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
  res.json({ data: mentor ? await calendarStatus(mentor.id) : { connected: false, email: null, connectedAt: null } });
});
mentorCalendarRouter.delete("/", async (req, res) => {
  await disconnectCalendar(req.user!.id);
  res.status(204).end();
});
