// Kartu sesi per pembeli di Dashboard Mentor (FR-84) dan ganti link meeting sesi terkonfirmasi (FR-26).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi, subscribePro } from "./helpers.js";
import { lobbyWorld } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
  admin = await createUser({ role: "ADMIN" });
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// Mentor yang sudah siap tampil: kuota, topik, lomba, dan slot masa depan (FR-84).
async function readyMentor(tier: "BUDDY" | "ACE" | "VETERAN" = "ACE", weeklyQuota = 5) {
  const account = await createUser({ role: "MENTOR", name: `Mentor ${tier}` });
  const mentor = await prisma.mentor.create({
    data: {
      userId: account.user.id,
      expertise: ["Business Plan"],
      bio: "Pernah membimbing belasan tim ke tingkat nasional.",
      meetUrl: "https://meet.google.com/abc-defg-hij",
      tier,
      weeklyQuota,
      topic1Key: "KENALAN_BRAINSTORM",
      topic2Key: "REVIEW_PROPOSAL",
    },
  });
  await prisma.mentorCompetition.create({ data: { mentorId: mentor.id, kegiatanId: w.event.id } });
  // Satu slot kosong di masa depan supaya mentor tampil di Cari Mentor (FR-84).
  const start = new Date(Date.now() + 20 * DAY);
  await prisma.mentorSlot.create({ data: { mentorId: mentor.id, startsAt: start, endsAt: new Date(start.getTime() + HOUR) } });
  return { ...account, mentorId: mentor.id };
}

const slotAt = (mentorId: string, startsAt: Date) =>
  prisma.mentorSlot.create({ data: { mentorId, startsAt, endsAt: new Date(startsAt.getTime() + HOUR) } });

const soon = (days: number, hour = 0) => new Date(Date.now() + days * DAY + hour * HOUR);

// Pembeli biasa (bukan peserta lomba) membeli paket yang sudah diaktifkan admin.
async function activePackage(mentor: { mentorId: string }) {
  const buyer = await createUser({});
  const created = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.mentorId } });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const active = await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
  assert.equal(active.status, 200);
  return { buyer, mentoringId: created.body.data.id as string };
}

const requestSession = (cookie: string, mentoringId: string, stage: "IDE" | "REVIEW", slotId: string) =>
  request("POST", `/mentorings/${mentoringId}/sessions`, { cookie, body: { stage, slotId } });

describe("kartu sesi per pembeli di dashboard mentor (FR-84)", () => {
  test("dashboard mengirim kedua sesi tiap pembeli tanpa data pribadi selain nama, fakultas, lomba, catatan", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    await request("PUT", `/mentorings/${mentoringId}/note`, { cookie: buyer.cookie, body: { note: "Fokus ke pitch deck" } });
    const slot = await slotAt(mentor.mentorId, soon(3));
    const asked = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    assert.equal(asked.status, 201, JSON.stringify(asked.body));

    const before = await request("GET", "/mentors/me", { cookie: mentor.cookie });
    const card = before.body.data.buyers.find((b: { mentoringId: string }) => b.mentoringId === mentoringId);
    assert.ok(card);
    assert.equal(card.status, "ACTIVE");
    assert.equal(card.buyerNote, "Fokus ke pitch deck");
    assert.deepEqual(Object.keys(card).sort(), [
      "buyerFaculty", "buyerName", "buyerNote", "buyerNoteUpdatedAt", "competition", "mentoringId", "messageDeadline", "sessions", "status",
    ]);
    assert.equal(card.sessions.length, 1);
    assert.equal(card.sessions[0].state, "MENUNGGU_MENTOR");
    assert.equal(JSON.stringify(card).includes(buyer.user.email), false, "email pembeli tidak ikut");

    await request("POST", `/mentor-sessions/${asked.body.data.id}/accept`, { cookie: mentor.cookie, body: { meetUrl: "https://meet.google.com/aaa-bbbb-ccc" } });
    const after = await request("GET", "/mentors/me", { cookie: mentor.cookie });
    const confirmed = after.body.data.buyers.find((b: { mentoringId: string }) => b.mentoringId === mentoringId).sessions[0];
    assert.equal(confirmed.state, "TERKONFIRMASI");
    assert.equal(confirmed.meetUrl, "https://meet.google.com/aaa-bbbb-ccc");
  });

  test("mentor bisa mengganti link meeting sesi terkonfirmasi; pembeli melihat link baru", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const asked = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    const sessionId = asked.body.data.id as string;

    const early = await request("PUT", `/mentor-sessions/${sessionId}/meet-url`, { cookie: mentor.cookie, body: { meetUrl: "https://meet.google.com/xxx-yyyy-zzz" } });
    assert.equal(early.status, 409, "belum terkonfirmasi");

    await request("POST", `/mentor-sessions/${sessionId}/accept`, { cookie: mentor.cookie, body: {} });
    const bad = await request("PUT", `/mentor-sessions/${sessionId}/meet-url`, { cookie: mentor.cookie, body: { meetUrl: "bukan link" } });
    assert.equal(bad.status, 400);
    const stranger = await readyMentor("BUDDY");
    const forbidden = await request("PUT", `/mentor-sessions/${sessionId}/meet-url`, { cookie: stranger.cookie, body: { meetUrl: "https://meet.google.com/xxx-yyyy-zzz" } });
    assert.equal(forbidden.status, 403);

    const ok = await request("PUT", `/mentor-sessions/${sessionId}/meet-url`, { cookie: mentor.cookie, body: { meetUrl: "https://meet.google.com/xxx-yyyy-zzz" } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    const seen = await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });
    assert.equal(seen.body.data.sessions[0].meetUrl, "https://meet.google.com/xxx-yyyy-zzz");
    const notif = await prisma.notification.findFirst({ where: { userId: buyer.user.id, type: "SESSION_MEET_URL" } });
    assert.ok(notif, "pembeli dikabari");
  });
});
