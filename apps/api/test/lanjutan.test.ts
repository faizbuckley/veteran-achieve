// Lanjutan item Should: harga Veteran (FR-71), pembatalan sesi (FR-28), chat lobby (FR-22),
// label jarang merespons (FR-57), dan pengingat deadline H-3 (FR-39).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi, subscribePro } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld, NOTE, view } from "./lobby-helpers.js";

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

async function mentorUser(tier: "BUDDY" | "ACE" | "VETERAN" = "ACE", weeklyQuota = 5) {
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

// Paket aktif dengan satu mentor yang menawarkan lomba itu.
async function activePackage(mentor: { mentorId: string }, team: { lobbyId: string; kegiatanId: string }) {
  await prisma.mentorCompetition.create({ data: { mentorId: mentor.mentorId, kegiatanId: team.kegiatanId } });
  const created = await request("POST", `/lobbies/${team.lobbyId}/mentoring`, { cookie: w.host.cookie, body: { mentorId: mentor.mentorId } });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
  return created.body.data.id as string;
}

const slotAt = (mentorId: string, startsAt: Date) =>
  prisma.mentorSlot.create({ data: { mentorId, startsAt, endsAt: new Date(startsAt.getTime() + HOUR) } });

describe("harga Veteran (FR-71)", () => {
  test("default 110.000, lalu mentor Veteran mengisi harga dalam rentang", async () => {
    const mentor = await mentorUser("VETERAN");
    const before = await request("GET", `/mentors/${mentor.mentorId}`);
    assert.equal(before.body.data.price, 110_000);

    const ok = await request("PUT", "/mentors/me/price", { cookie: mentor.cookie, body: { price: 115_000 } });
    assert.equal(ok.status, 200);
    assert.equal((await request("GET", `/mentors/${mentor.mentorId}`)).body.data.price, 115_000);

    assert.equal((await request("PUT", "/mentors/me/price", { cookie: mentor.cookie, body: { price: 109_000 } })).status, 400);
    assert.equal((await request("PUT", "/mentors/me/price", { cookie: mentor.cookie, body: { price: 121_000 } })).status, 400);
  });

  test("tier Buddy dan Ace tidak bisa mengubah harga", async () => {
    const ace = await mentorUser("ACE");
    const res = await request("PUT", "/mentors/me/price", { cookie: ace.cookie, body: { price: 115_000 } });
    assert.equal(res.status, 409);
  });

  test("pembelian paket memakai harga Veteran yang dipilih mentor", async () => {
    const mentor = await mentorUser("VETERAN");
    await request("PUT", "/mentors/me/price", { cookie: mentor.cookie, body: { price: 118_000 } });
    const team = await lockedTeam();
    await prisma.mentorCompetition.create({ data: { mentorId: mentor.mentorId, kegiatanId: team.kegiatanId } });

    const res = await request("POST", `/lobbies/${team.lobbyId}/mentoring`, { cookie: w.host.cookie, body: { mentorId: mentor.mentorId } });
    assert.equal(res.body.data.price, 118_000);
  });
});

describe("pembatalan sesi (FR-28)", () => {
  test("anggota membatalkan sebelum jadwal, slot kembali kosong, dan kuota pulih", async () => {
    const mentor = await mentorUser("ACE", 1);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const s = await slotAt(mentor.mentorId, new Date(Date.now() + 2 * DAY));
    const booked = await request("POST", `/mentorings/${mentoringId}/sessions`, { cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id } });
    assert.equal(booked.status, 201);

    const cancel = await request("POST", `/mentoring-sessions/${booked.body.data.id}/cancel`, { cookie: team.member.cookie });
    assert.equal(cancel.status, 204);

    const again = await request("POST", `/mentorings/${mentoringId}/sessions`, { cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id } });
    assert.equal(again.status, 201);
  });

  test("sesi yang sudah dimulai tidak bisa dibatalkan, dan orang luar ditolak", async () => {
    const mentor = await mentorUser("ACE", 5);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const s = await slotAt(mentor.mentorId, new Date(Date.now() + 2 * DAY));
    const booked = await request("POST", `/mentorings/${mentoringId}/sessions`, { cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id } });
    const sessionId = booked.body.data.id as string;

    const stranger = await createUser({ campusId: w.base.campus.id });
    assert.equal((await request("POST", `/mentoring-sessions/${sessionId}/cancel`, { cookie: stranger.cookie })).status, 403);

    await prisma.mentorSlot.update({ where: { id: s.id }, data: { startsAt: new Date(Date.now() - HOUR), endsAt: new Date(Date.now() + HOUR) } });
    assert.equal((await request("POST", `/mentoring-sessions/${sessionId}/cancel`, { cookie: w.host.cookie })).status, 409);
  });

  test("mentor juga bisa membatalkan sesinya", async () => {
    const mentor = await mentorUser("ACE", 5);
    const team = await lockedTeam();
    const mentoringId = await activePackage(mentor, team);
    const s = await slotAt(mentor.mentorId, new Date(Date.now() + 2 * DAY));
    const booked = await request("POST", `/mentorings/${mentoringId}/sessions`, { cookie: w.host.cookie, body: { stage: "IDE", slotId: s.id } });

    const res = await request("POST", `/mentoring-sessions/${booked.body.data.id}/cancel`, { cookie: mentor.cookie });
    assert.equal(res.status, 204);
  });
});

describe("chat lobby (FR-22)", () => {
  test("anggota mengirim dan membaca pesan; orang luar ditolak", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");

    const sent = await request("POST", `/lobbies/${lobby.id}/messages`, { cookie: a.cookie, body: { body: "Halo, siap!" } });
    assert.equal(sent.status, 201);

    const list = await request("GET", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie });
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].body, "Halo, siap!");
    assert.equal(list.body.data[0].authorName, a.user.name);

    const stranger = await w.person();
    assert.equal((await request("GET", `/lobbies/${lobby.id}/messages`, { cookie: stranger.cookie })).status, 403);
  });

  test("pesan kosong atau lebih dari 500 karakter ditolak; polling dengan after", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    assert.equal((await request("POST", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie, body: { body: "   " } })).status, 400);
    assert.equal((await request("POST", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie, body: { body: "x".repeat(501) } })).status, 400);

    await request("POST", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie, body: { body: "Pesan pertama" } });
    const first = await request("GET", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie });
    const cursor = first.body.data[0].createdAt;
    await new Promise((r) => setTimeout(r, 15));
    await request("POST", `/lobbies/${lobby.id}/messages`, { cookie: w.host.cookie, body: { body: "Pesan kedua" } });

    const fresh = await request("GET", `/lobbies/${lobby.id}/messages?after=${encodeURIComponent(cursor)}`, { cookie: w.host.cookie });
    assert.deepEqual(fresh.body.data.map((m: { body: string }) => m.body), ["Pesan kedua"]);
  });
});

describe("label jarang merespons (FR-57)", () => {
  test("setelah 3 permintaan kedaluwarsa, lobby disembunyikan dan diberi label; host menjawab mengembalikannya", async () => {
    const lobby = await createdLobby(w.host, w.event.id, { slots: 4, rolesNeeded: ["Frontend", "UI/UX", "Data"] });
    for (let i = 0; i < 3; i++) {
      const p = await w.person();
      await act(p, `/${lobby.id}/join-requests`, { role: "Frontend", note: NOTE });
      await prisma.lobbyMember.update({
        where: { lobbyId_userId: { lobbyId: lobby.id, userId: p.user.id } },
        data: { updatedAt: new Date(Date.now() - 3 * DAY) },
      });
    }
    await view(w.host, lobby.id); // menjalankan kedaluwarsa

    const detail = await view(w.host, lobby.id);
    assert.equal(detail.body.data.slowResponder, true);

    const browse = await request("GET", "/lobbies", { cookie: w.host.cookie });
    assert.equal(browse.body.data.some((l: { id: string }) => l.id === lobby.id), false);

    const someone = await w.person();
    const next = await w.person();
    await act(next, `/${lobby.id}/join-requests`, { role: "UI/UX", note: NOTE });
    await act(w.host, `/${lobby.id}/join-requests/${next.user.id}/reject`, { reason: "Belum cocok" });
    const back = await request("GET", "/lobbies", { cookie: someone.cookie });
    assert.equal(back.body.data.some((l: { id: string }) => l.id === lobby.id), true);
  });
});

describe("pengingat deadline H-3 (FR-39)", () => {
  test("lomba yang di-bookmark dan deadline-nya tiga hari lagi diingatkan sekali", async () => {
    const soon = await w.lomba({ deadline: new Date(Date.now() + 2 * DAY), visibleUntil: new Date(Date.now() + 2 * DAY) });
    const later = await w.lomba({ deadline: new Date(Date.now() + 30 * DAY), visibleUntil: new Date(Date.now() + 30 * DAY) });
    const me = await w.person();
    await request("POST", `/kegiatan/${soon.id}/bookmark`, { cookie: me.cookie });
    await request("POST", `/kegiatan/${later.id}/bookmark`, { cookie: me.cookie });

    const first = await request("GET", "/me/notifications", { cookie: me.cookie });
    const reminders = first.body.data.filter((n: { type: string }) => n.type === "DEADLINE_REMINDER");
    assert.equal(reminders.length, 1);

    const second = await request("GET", "/me/notifications", { cookie: me.cookie });
    assert.equal(second.body.data.filter((n: { type: string }) => n.type === "DEADLINE_REMINDER").length, 1);
  });
});
