// Sambungan Google Calendar mentor dan link Meet otomatis per sesi (FR-26, FR-84, FR-85).
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { AppError, conflict, forbidden, notFound } from "../lib/errors.js";
import {
  calendarReconnect,
  createMeetEvent,
  deleteMeetEvent,
  encryptToken,
  revokeCalendar,
} from "../lib/googleCalendar.js";
import { notify } from "./notify.js";

const STAGE_TITLE = { IDE: "Sesi Ideate", REVIEW: "Sesi Review" } as const;

async function mentorIdOf(userId: string) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  return mentor.id;
}

export async function saveCalendar(userId: string, googleEmail: string, refreshToken: string) {
  const mentorId = await mentorIdOf(userId);
  const data = { googleEmail, refreshToken: encryptToken(refreshToken), connectedAt: new Date() };
  await prisma.mentorCalendar.upsert({ where: { mentorId }, create: { mentorId, ...data }, update: data });
}

export async function calendarStatus(mentorId: string) {
  const row = await prisma.mentorCalendar.findUnique({ where: { mentorId }, select: { googleEmail: true, connectedAt: true } });
  return row ? { connected: true, email: row.googleEmail, connectedAt: row.connectedAt } : { connected: false, email: null, connectedAt: null };
}

export async function disconnectCalendar(userId: string) {
  const mentorId = await mentorIdOf(userId);
  const row = await prisma.mentorCalendar.findUnique({ where: { mentorId } });
  if (!row) return;
  await prisma.mentorCalendar.delete({ where: { mentorId } });
  await revokeCalendar(row.refreshToken);
}

/** Buat event di Google Calendar mentor beserta link Meet, lalu simpan ke sesi. */
export async function generateMeet(sessionId: string, mentorUserId: string) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true, stage: true, state: true, meetUrl: true, calendarEventId: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentor: { select: { id: true, userId: true, calendar: true } },
      mentoring: { select: { createdById: true, createdBy: { select: { name: true } }, kegiatan: { select: { title: true } } } },
    },
  });
  if (!s) throw notFound("Sesi tidak ditemukan");
  if (s.mentor.userId !== mentorUserId) throw forbidden("Hanya mentor sesi ini yang bisa membuat link");
  if (s.state !== "TERKONFIRMASI") throw conflict("Link Meet hanya bisa dibuat untuk sesi yang terkonfirmasi");
  if (s.slot.endsAt.getTime() <= Date.now()) throw conflict("Sesi sudah lewat");
  const view = (meetUrl: string, reused: boolean) => ({ id: s.id, stage: s.stage, slot: s.slot, meetUrl, reused });
  // Sudah pernah dibuat otomatis: kembalikan yang ada, jangan bikin event ganda.
  if (s.calendarEventId && s.meetUrl) return view(s.meetUrl, true);
  if (!s.mentor.calendar) {
    throw new AppError(409, "CALENDAR_NOT_CONNECTED", "Sambungkan Google Calendar dulu, atau isi link manual.");
  }

  const competition = s.mentoring.kegiatan?.title;
  let event;
  try {
    event = await createMeetEvent(s.mentor.calendar.refreshToken, {
      requestId: randomUUID(),
      summary: `Veteran Achieve · ${STAGE_TITLE[s.stage]} · ${s.mentoring.createdBy.name}`,
      description: [
        `Sesi Mentoring Veteran Achieve, 60 menit.`,
        `Pembeli: ${s.mentoring.createdBy.name}${competition ? ` (${competition})` : ""}.`,
        `Link ini juga tampil di halaman Sesi Mentoring pembeli.`,
      ].join("\n"),
      startsAt: s.slot.startsAt,
      endsAt: s.slot.endsAt,
    });
  } catch (err) {
    // Izin dicabut dari akun Google: lepas sambungan supaya mentor diminta menyambung ulang.
    if (err instanceof AppError && err.code === calendarReconnect().code) {
      await prisma.mentorCalendar.delete({ where: { mentorId: s.mentor.id } }).catch(() => undefined);
    }
    throw err;
  }

  const saved = await prisma.mentoringSession.updateMany({
    where: { id: s.id, state: "TERKONFIRMASI", calendarEventId: null },
    data: { meetUrl: event.meetUrl, calendarEventId: event.eventId },
  });
  if (saved.count === 0) {
    // Klik ganda atau sesi berubah saat menunggu Google: buang event baru.
    await deleteMeetEvent(s.mentor.calendar.refreshToken, event.eventId);
    const current = await prisma.mentoringSession.findUnique({ where: { id: s.id }, select: { meetUrl: true, state: true } });
    if (current?.state === "TERKONFIRMASI" && current.meetUrl) return view(current.meetUrl, true);
    throw conflict("Sesi berubah saat link dibuat. Muat ulang halaman.");
  }
  await notify(prisma, [s.mentoring.createdById], "SESSION_MEET_URL", "Link meeting siap", "Mentor membuat link Google Meet untuk sesimu. Cek di halaman Sesi Mentoring.");
  return { ...view(event.meetUrl, false), htmlLink: event.htmlLink };
}

/** Hapus event Calendar milik sesi (dipanggil saat sesi dibatalkan atau link diganti manual). */
export async function dropSessionEvent(sessionId: string) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: { calendarEventId: true, mentor: { select: { calendar: { select: { refreshToken: true } } } } },
  });
  if (!s?.calendarEventId) return;
  if (s.mentor.calendar) await deleteMeetEvent(s.mentor.calendar.refreshToken, s.calendarEventId);
  await prisma.mentoringSession.updateMany({ where: { id: sessionId }, data: { calendarEventId: null } });
}
