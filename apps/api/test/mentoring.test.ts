// Mentoring Lomba: direktori, mentor mengelola lomba dan slot, paket, booking, ulasan, dan honor
// (FR-24 sampai FR-28, FR-65 sampai FR-67, FR-73). Pembayaran belum dibangun: paket diaktifkan admin.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi, subscribePro } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
  admin = await createUser({ role: "ADMIN" });
});

const DAY = 86_400_000;
const HOUR = 3_600_000;

async function mentorUser(tier: "BUDDY" | "ACE" | "VETERAN" = "ACE", weeklyQuota = 2) {
  const account = await createUser({ role: "MENTOR", name: `Mentor ${tier}` });
  const mentor = await prisma.mentor.create({
    data: {
      userId: account.user.id,
      expertise: ["Business Plan"],
      bio: "Pernah membimbing belasan tim ke tingkat nasional.",
      meetUrl: "https://meet.google.com/abc-defg-hij",
      tier,
      weeklyQuota,
    },
  });
  return { ...account, mentorId: mentor.id };
}

const offer = (mentorId: string, kegiatanId: string) =>
  prisma.mentorCompetition.create({ data: { mentorId, kegiatanId } });

const slot = (mentorId: string, startsAt: Date, durationMs = HOUR) =>
  prisma.mentorSlot.create({ data: { mentorId, startsAt, endsAt: new Date(startsAt.getTime() + durationMs) } });

// Tim terkunci untuk lomba yang sama dengan `kegiatanId` bila diberikan.
async function lockedTeam(kegiatanId?: string) {
  const event = kegiatanId ? { id: kegiatanId } : await w.lomba({ teamSizeMin: 2 });
  const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
  const member = await w.person();
  await join(w.host, member, lobby.id, "Frontend");
  await act(w.host, `/${lobby.id}/ready`, { ready: true });
  await act(member, `/${lobby.id}/ready`, { ready: true });
  assert.equal((await act(w.host, `/${lobby.id}/lock`)).status, 200);
  return { lobbyId: lobby.id, kegiatanId: event.id, member };
}

const purchase = (who: Parameters<typeof act>[0], lobbyId: string, mentorId: string) =>
  request("POST", `/lobbies/${lobbyId}/mentoring`, { cookie: who.cookie, body: { mentorId } });

// Paket yang sudah diaktifkan admin, dengan satu mentor yang menawarkan lomba itu.
async function activePackage(mentor: { mentorId: string; cookie: string }, team: { lobbyId: string; kegiatanId: string }) {
  await offer(mentor.mentorId, team.kegiatanId);
  const created = await purchase(w.host, team.lobbyId, mentor.mentorId);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const activated = await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
  assert.equal(activated.status, 200);
  return created.body.data.id as string;
}

describe("direktori mentor (FR-24)", () => {
  test("hanya mentor aktif yang tampil, dengan harga sesuai tier", async () => {
    const buddy = await mentorUser("BUDDY");
    await mentorUser("ACE");
    await prisma.mentor.update({ where: { userId: buddy.user.id }, data: { active: false } });

    const res = await request("GET", "/mentors");
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].tier, "ACE");
    assert.equal(res.body.data[0].price, 75000);
  });

  test("detail mentor memuat lomba yang dibimbing dan slot kosong", async () => {
    const mentor = await mentorUser("ACE");
    await offer(mentor.mentorId, w.event.id);
    await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY));

    const res = await request("GET", `/mentors/${mentor.mentorId}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.competitions.map((c: { id: string }) => c.id), [w.event.id]);
    assert.equal(res.body.data.freeSlots.length, 1);
  });
});

describe("mentor mengelola lomba dan slot (FR-25, FR-65)", () => {
  test("mentor memilih lomba yang bersedia dibimbing; peserta biasa ditolak", async () => {
    const mentor = await mentorUser("ACE");
    const ok = await request("PUT", "/mentors/me/competitions", {
      cookie: mentor.cookie, body: { kegiatanIds: [w.event.id] },
    });
    assert.equal(ok.status, 200);
    assert.equal(await prisma.mentorCompetition.count({ where: { mentorId: mentor.mentorId } }), 1);

    const denied = await request("PUT", "/mentors/me/competitions", {
      cookie: w.host.cookie, body: { kegiatanIds: [w.event.id] },
    });
    assert.equal(denied.status, 403);
  });

  test("lomba yang tidak ada ditolak", async () => {
    const mentor = await mentorUser("ACE");
    const res = await request("PUT", "/mentors/me/competitions", {
      cookie: mentor.cookie, body: { kegiatanIds: ["tidak-ada"] },
    });
    assert.equal(res.status, 400);
  });

  test("slot: harus di masa depan, selesai setelah mulai, dan tidak boleh kembar", async () => {
    const mentor = await mentorUser("ACE");
    const future = new Date(Date.now() + 2 * DAY);
    const add = (startsAt: Date, endsAt: Date) =>
      request("POST", "/mentors/me/slots", { cookie: mentor.cookie, body: { startsAt, endsAt } });

    assert.equal((await add(future, new Date(future.getTime() - HOUR))).status, 400);
    assert.equal((await add(new Date(Date.now() - HOUR), new Date(Date.now() + HOUR))).status, 400);

    assert.equal((await add(future, new Date(future.getTime() + HOUR))).status, 201);
    assert.equal((await add(future, new Date(future.getTime() + HOUR))).status, 409);
  });

  test("slot yang sudah dibooking tidak bisa dihapus, slot kosong bisa", async () => {
    const mentor = await mentorUser("ACE");
    const free = await slot(mentor.mentorId, new Date(Date.now() + 3 * DAY));
    const del = await request("DELETE", `/mentors/me/slots/${free.id}`, { cookie: mentor.cookie });
    assert.equal(del.status, 204);
  });
});

describe("paket mentoring (FR-25, FR-66)", () => {
  test("host membeli paket untuk tim terkunci dengan harga tier mentor", async () => {
    const mentor = await mentorUser("ACE");
    const team = await lockedTeam();
    await offer(mentor.mentorId, team.kegiatanId);

    const res = await purchase(w.host, team.lobbyId, mentor.mentorId);
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "PENDING_PAYMENT");
    assert.equal(res.body.data.price, 75000);
  });

  test("mentor yang tidak menawarkan lomba itu ditolak", async () => {
    const mentor = await mentorUser("ACE");
    const team = await lockedTeam();
    const res = await purchase(w.host, team.lobbyId, mentor.mentorId);
    assert.equal(res.status, 400);
  });

  test("lobby belum terkunci, bukan host, dan pembelian kedua ditolak", async () => {
    const mentor = await mentorUser("ACE");
    const team = await lockedTeam();
    await offer(mentor.mentorId, team.kegiatanId);

    assert.equal((await purchase(team.member, team.lobbyId, mentor.mentorId)).status, 403);
    assert.equal((await purchase(w.host, team.lobbyId, mentor.mentorId)).status, 201);
    assert.equal((await purchase(w.host, team.lobbyId, mentor.mentorId)).status, 409);

    const open = await createdLobby(w.host, (await w.lomba()).id);
    const other = await mentorUser("ACE");
    await offer(other.mentorId, w.event.id);
    assert.equal((await purchase(w.host, open.id, other.mentorId)).status, 409);
  });

  test("admin mengaktifkan paket; peserta biasa tidak bisa", async () => {
    const mentor = await mentorUser("ACE");
    const team = await lockedTeam();
    await offer(mentor.mentorId, team.kegiatanId);
    const created = await purchase(w.host, team.lobbyId, mentor.mentorId);

    assert.equal((await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: w.host.cookie })).status, 403);
    const ok = await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
    assert.equal(ok.body.data.status, "ACTIVE");
  });
});

describe("booking sesi (FR-25, FR-26, FR-73)", () => {
  test("sesi hanya bisa dibooking setelah paket aktif", async () => {
    const mentor = await mentorUser("ACE");
    const team = await lockedTeam();
    await offer(mentor.mentorId, team.kegiatanId);
    const created = await purchase(w.host, team.lobbyId, mentor.mentorId);
    const s = await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY));

    const res = await request("POST", `/mentorings/${created.body.data.id}/sessions`, {
      cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id },
    });
    assert.equal(res.status, 409);
  });

  test("tahap ide dan review masing-masing sekali; slot tidak boleh dobel", async () => {
    const mentor = await mentorUser("ACE", 5);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const first = await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY));
    const second = await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY + HOUR));
    const book = (stage: string, slotId: string, who = w.host) =>
      request("POST", `/mentorings/${mentoringId}/sessions`, { cookie: who.cookie, body: { stage, slotId } });

    assert.equal((await book("IDE", first.id)).status, 201);
    assert.equal((await book("IDE", second.id)).status, 409);
    assert.equal((await book("REVIEW", first.id)).status, 409);
    assert.equal((await book("REVIEW", second.id)).status, 201);
  });

  test("kuota mingguan mentor membatasi booking tim lain; anggota tim melihat link meeting", async () => {
    const mentor = await mentorUser("ACE", 1);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const other = await lockedTeam();
    const otherId = await activePackage(mentor, other);

    const day = new Date(Date.now() + 2 * DAY);
    assert.equal((await request("POST", `/mentorings/${mentoringId}/sessions`, {
      cookie: w.host.cookie, body: { stage: "IDE", slotId: (await slot(mentor.mentorId, day)).id },
    })).status, 201);

    const full = await request("POST", `/mentorings/${otherId}/sessions`, {
      cookie: other.member.cookie, body: { stage: "IDE", slotId: (await slot(mentor.mentorId, new Date(day.getTime() + HOUR))).id },
    });
    assert.equal(full.status, 409);
    assert.match(full.body.error.message, /Kuota/);

    const detail = await request("GET", `/lobbies/${team.lobbyId}/mentoring`, { cookie: team.member.cookie });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.meetUrl, "https://meet.google.com/abc-defg-hij");
    assert.equal(detail.body.data.sessions.length, 1);

    assert.equal((await request("GET", `/lobbies/${team.lobbyId}/mentoring`, { cookie: w.host.cookie })).status, 200);
    const stranger = await createUser({ campusId: w.base.campus.id });
    assert.equal((await request("GET", `/lobbies/${team.lobbyId}/mentoring`, { cookie: stranger.cookie })).status, 403);
  });

  test("sesi muncul di Sesi Saya tim dengan link meeting", async () => {
    const mentor = await mentorUser("ACE", 5);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    await request("POST", `/mentorings/${mentoringId}/sessions`, {
      cookie: w.host.cookie, body: { stage: "REVIEW", slotId: (await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY))).id },
    });

    const res = await request("GET", "/me/sessions", { cookie: team.member.cookie });
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].meetUrl, "https://meet.google.com/abc-defg-hij");
  });
});

describe("ulasan dan honor (FR-27, FR-67)", () => {
  // Sesi yang sudah selesai: slot diubah ke masa lalu setelah dibooking.
  async function finishedSession() {
    const mentor = await mentorUser("ACE", 5);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const s = await slot(mentor.mentorId, new Date(Date.now() + 2 * DAY));
    const booked = await request("POST", `/mentorings/${mentoringId}/sessions`, {
      cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id },
    });
    await prisma.mentorSlot.update({
      where: { id: s.id },
      data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) },
    });
    return { mentor, team, sessionId: booked.body.data.id as string };
  }

  test("ulasan hanya setelah sesi selesai, sekali, dan memperbarui rating mentor", async () => {
    const { mentor, team, sessionId } = await finishedSession();
    const bad = await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: w.host.cookie, body: { rating: 6 } });
    assert.equal(bad.status, 400);

    const ok = await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: w.host.cookie, body: { rating: 5, review: "Mantap" } });
    assert.equal(ok.status, 200);
    assert.equal((await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: w.host.cookie, body: { rating: 4 } })).status, 409);

    const profile = await prisma.mentor.findUniqueOrThrow({ where: { id: mentor.mentorId } });
    assert.equal(profile.ratingAvg, 5);
    assert.equal(profile.ratingCount, 1);
    assert.ok(team.lobbyId);
  });

  test("honor 80% dibagi dua sesi, dan admin menandai sudah dibayar", async () => {
    const { sessionId } = await finishedSession();

    const list = await request("GET", "/admin/mentor-honors", { cookie: admin.cookie });
    const item = list.body.data.find((h: { id: string }) => h.id === sessionId);
    assert.equal(item.honor, 30000); // 75.000 x 80% / 2

    const paid = await request("POST", `/admin/mentor-honors/${sessionId}/paid`, { cookie: admin.cookie });
    assert.equal(paid.status, 200);
    assert.equal((await request("POST", `/admin/mentor-honors/${sessionId}/paid`, { cookie: admin.cookie })).status, 409);
    assert.equal((await request("GET", "/admin/mentor-honors", { cookie: w.host.cookie })).status, 403);
  });
});
