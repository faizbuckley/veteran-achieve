// Notifikasi dalam aplikasi (FR-55): kejadian di lobby, laporan, dan mentoring.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, requestForm, startApi, stopApi, subscribePro } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld, NOTE, view } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
});

const inbox = (who: Parameters<typeof act>[0]) => request("GET", "/me/notifications", { cookie: who.cookie });
const types = (res: { body: { data: { type: string }[] } }) => res.body.data.map((n) => n.type);

describe("kejadian lobby", () => {
  test("permintaan gabung memberi tahu host, lalu diterima memberi tahu pemohon", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    const a = await w.person();
    await act(a, `/${lobby.id}/join-requests`, { role: "Frontend", note: NOTE });

    assert.ok(types(await inbox(w.host)).includes("LOBBY_REQUEST"));

    await act(w.host, `/${lobby.id}/join-requests/${a.user.id}/accept`);
    assert.ok(types(await inbox(a)).includes("LOBBY_ACCEPTED"));
  });

  test("penolakan membawa alasan ke pemohon", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    const a = await w.person();
    await act(a, `/${lobby.id}/join-requests`, { role: "Frontend", note: NOTE });
    await act(w.host, `/${lobby.id}/join-requests/${a.user.id}/reject`, { reason: "Role sudah cukup" });

    const { body } = await inbox(a);
    const rejected = body.data.find((n: { type: string }) => n.type === "LOBBY_REJECTED");
    assert.match(rejected.body, /Role sudah cukup/);
  });

  test("permintaan yang kedaluwarsa memberi tahu pemohon", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    const a = await w.person();
    await act(a, `/${lobby.id}/join-requests`, { role: "Frontend", note: NOTE });
    await prisma.lobbyMember.update({
      where: { lobbyId_userId: { lobbyId: lobby.id, userId: a.user.id } },
      data: { updatedAt: new Date(Date.now() - 3 * 86_400_000) },
    });

    await view(w.host, lobby.id);
    assert.ok(types(await inbox(a)).includes("LOBBY_EXPIRED"));
  });
});

describe("notifikasi mentoring dan laporan", () => {
  test("mentor diberi tahu saat paket aktif dan saat ada permintaan sesi", async () => {
    const account = await createUser({ role: "MENTOR" });
    const mentor = await prisma.mentor.create({
      data: {
        userId: account.user.id, expertise: ["Programming"], bio: "Bio mentor", meetUrl: "https://meet.google.com/abc-defg-hij",
        tier: "BUDDY", weeklyQuota: 3, topic1Key: "KENALAN_BRAINSTORM", topic2Key: "REVIEW_DECK",
      },
    });
    await prisma.mentorCompetition.create({ data: { mentorId: mentor.id, kegiatanId: w.event.id } });
    await prisma.mentorSlot.create({
      data: { mentorId: mentor.id, startsAt: new Date(Date.now() + 20 * 86_400_000), endsAt: new Date(Date.now() + 20 * 86_400_000 + 3_600_000) },
    });
    const buyer = await createUser({});
    const created = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.id } });
    await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: (await createUser({ role: "ADMIN" })).cookie });
    assert.ok(types(await inbox(account)).includes("MENTORING_PURCHASED"));

    const s = await prisma.mentorSlot.create({
      data: { mentorId: mentor.id, startsAt: new Date(Date.now() + 2 * 86_400_000), endsAt: new Date(Date.now() + 2 * 86_400_000 + 3_600_000) },
    });
    await request("POST", `/mentorings/${created.body.data.id}/sessions`, { cookie: buyer.cookie, body: { stage: "IDE", slotId: s.id } });
    assert.ok(types(await inbox(account)).includes("SESSION_REQUEST"));
  });

  test("hasil yang disetujui admin memberi tahu pelapor", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const event = await w.lomba({ teamSizeMin: 2 });
    const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");
    await act(w.host, `/${lobby.id}/ready`, { ready: true });
    await act(member, `/${lobby.id}/ready`, { ready: true });
    await act(w.host, `/${lobby.id}/lock`);

    const sent = await requestForm("POST", `/lobbies/${lobby.id}/reports`, {
      cookie: member.cookie,
      fields: { kind: "RESULT", rank: "JUARA_2" },
      files: { file: Object.assign(new Blob([Buffer.from("%PDF-1.4 sertifikat")], { type: "application/pdf" }), { name: "sertifikat.pdf" }) },
    });
    assert.equal(sent.status, 201);

    const approved = await request("POST", `/admin/team-reports/${sent.body.data.id}/approve`, { cookie: admin.cookie });
    assert.equal(approved.status, 200);
    assert.ok(types(await inbox(member)).includes("REPORT_REVIEWED"));
  });

  test("inbox: daftar terbaru, hitungan belum dibaca, dan tandai dibaca", async () => {
    // Lomba jauh dari deadline supaya tidak ada pengingat H-7 yang ikut terhitung.
    const far = await w.lomba({ deadline: new Date(Date.now() + 30 * 86_400_000), visibleUntil: new Date(Date.now() + 30 * 86_400_000) });
    const lobby = await createdLobby(w.host, far.id);
    const a = await w.person();
    await act(a, `/${lobby.id}/join-requests`, { role: "Frontend", note: NOTE });
    await act(w.host, `/${lobby.id}/join-requests/${a.user.id}/accept`);

    const before = await inbox(a);
    assert.equal(before.body.meta.unread, 1);
    const id = before.body.data[0].id;

    assert.equal((await request("POST", `/me/notifications/${id}/read`, { cookie: a.cookie })).status, 204);
    assert.equal((await inbox(a)).body.meta.unread, 0);

    assert.equal((await request("POST", `/me/notifications/${id}/read`, { cookie: w.host.cookie })).status, 404);
    await request("POST", "/me/notifications/read-all", { cookie: a.cookie });
    assert.equal((await inbox(a)).body.meta.unread, 0);
  });
});
