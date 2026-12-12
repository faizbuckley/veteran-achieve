// Halaman mentor di luar dashboard: permintaan, riwayat, honor, lomba yang dibimbing, dan profil.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi, subscribePro } from "./helpers.js";
import { createdLobby, lobbyWorld } from "./lobby-helpers.js";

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
const soon = (days: number) => new Date(Date.now() + days * DAY);

async function mentorAccount() {
  const account = await createUser({ role: "MENTOR", name: "Mentor Portal" });
  const mentor = await prisma.mentor.create({
    data: {
      userId: account.user.id,
      expertise: ["UI/UX"],
      bio: "Pernah membimbing belasan tim ke tingkat nasional.",
      meetUrl: "https://meet.google.com/abc-defg-hij",
      tier: "ACE",
      weeklyQuota: 5,
      topic1Key: "KENALAN_BRAINSTORM",
      topic2Key: "REVIEW_PROPOSAL",
    },
  });
  return { ...account, mentorId: mentor.id };
}

const slotAt = (mentorId: string, startsAt: Date) =>
  prisma.mentorSlot.create({ data: { mentorId, startsAt, endsAt: new Date(startsAt.getTime() + HOUR) } });

// Paket aktif untuk mentor ini pada lomba w.event, lalu satu sesi diminta di slot yang diberikan.
// Dengan lobbyId, pembeli adalah anggota lobby itu, jadi sesinya punya konteks lomba (mengunci lomba, FR-65).
async function requestedSession(
  mentor: { mentorId: string },
  startsAt: Date,
  ctx?: { buyer: Awaited<ReturnType<typeof createUser>>; lobbyId: string },
) {
  await prisma.mentorCompetition.upsert({
    where: { mentorId_kegiatanId: { mentorId: mentor.mentorId, kegiatanId: w.event.id } },
    update: {},
    create: { mentorId: mentor.mentorId, kegiatanId: w.event.id },
  });
  // Slot dibuat dulu: pembelian hanya menerima mentor yang punya slot kosong ke depan (listedWhere).
  const slot = await slotAt(mentor.mentorId, startsAt);
  const buyer = ctx?.buyer ?? (await createUser({}));
  const created = await request("POST", "/mentorings", {
    cookie: buyer.cookie,
    body: { mentorId: mentor.mentorId, ...(ctx && { lobbyId: ctx.lobbyId }) },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
  const session = await request("POST", `/mentorings/${created.body.data.id}/sessions`, {
    cookie: buyer.cookie,
    body: { stage: "IDE", slotId: slot.id },
  });
  assert.equal(session.status, 201, JSON.stringify(session.body));
  return { buyer, slot, sessionId: session.body.data.id as string };
}

describe("halaman mentor: akses", () => {
  test("hanya mentor yang bisa membuka; tanpa login ditolak", async () => {
    const participant = await createUser({});
    for (const path of ["/requests", "/sessions", "/honor", "/competitions", "/profile"]) {
      assert.equal((await request("GET", `/mentors/me${path}`)).status, 401, path);
      assert.equal((await request("GET", `/mentors/me${path}`, { cookie: participant.cookie })).status, 403, path);
    }
  });
});

describe("permintaan dan riwayat sesi", () => {
  test("permintaan memuat tim, lomba, dan catatan pembeli", async () => {
    const mentor = await mentorAccount();
    await requestedSession(mentor, soon(3));
    const res = await request("GET", "/mentors/me/requests", { cookie: mentor.cookie });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    const [row] = res.body.data;
    assert.equal(row.state, "MENUNGGU_MENTOR");
    assert.equal(row.stage, "IDE");
    assert.ok(row.respondBy);
    assert.equal(typeof row.teamName, "string");
  });

  test("sesi yang selesai muncul di riwayat, bukan di permintaan", async () => {
    const mentor = await mentorAccount();
    const { slot, sessionId } = await requestedSession(mentor, soon(3));
    await request("POST", `/mentor-sessions/${sessionId}/accept`, { cookie: mentor.cookie, body: {} });
    await prisma.mentorSlot.update({
      where: { id: slot.id },
      data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) },
    });
    assert.equal(
      (await request("POST", `/mentor-sessions/${sessionId}/complete`, { cookie: mentor.cookie, body: { attended: true } })).status,
      200,
    );

    const history = await request("GET", "/mentors/me/sessions", { cookie: mentor.cookie });
    assert.equal(history.body.data.length, 1);
    assert.equal(history.body.data[0].state, "SELESAI");
    const requests = await request("GET", "/mentors/me/requests", { cookie: mentor.cookie });
    assert.equal(requests.body.data.length, 0);
  });

  test("menolak dengan alasan menghapus sesi dan alasan sampai ke pembeli", async () => {
    const mentor = await mentorAccount();
    const { buyer, sessionId } = await requestedSession(mentor, soon(3));
    const bad = await request("POST", `/mentor-sessions/${sessionId}/cancel`, { cookie: mentor.cookie, body: { reason: "x".repeat(301) } });
    assert.equal(bad.status, 400);
    const ok = await request("POST", `/mentor-sessions/${sessionId}/cancel`, { cookie: mentor.cookie, body: { reason: "Jadwal bentrok" } });
    assert.equal(ok.status, 204);
    const notes = await request("GET", "/me/notifications", { cookie: buyer.cookie });
    assert.ok(notes.body.data.some((n: { type: string; body: string }) => n.type === "SESSION_CANCELED_BY_MENTOR" && n.body.includes("Jadwal bentrok")));
  });
});

describe("honor", () => {
  test("sesi selesai yang belum direkap tampil sebagai periode berjalan", async () => {
    const mentor = await mentorAccount();
    const { slot, sessionId } = await requestedSession(mentor, soon(3));
    await request("POST", `/mentor-sessions/${sessionId}/accept`, { cookie: mentor.cookie, body: {} });
    await prisma.mentorSlot.update({
      where: { id: slot.id },
      data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) },
    });
    await request("POST", `/mentor-sessions/${sessionId}/complete`, { cookie: mentor.cookie, body: { attended: true } });

    const res = await request("GET", "/mentors/me/honor", { cookie: mentor.cookie });
    assert.equal(res.status, 200);
    const running = res.body.data.rows.find((r: { running: boolean }) => r.running);
    assert.ok(running);
    assert.equal(running.status, "BELUM_DIREKAP");
    assert.equal(running.sessionCount, 1);
    assert.equal(running.honorTotal, 32_000); // 80% dari Rp80.000 dibagi 2 sesi
    assert.equal(running.gross - running.platformFee, running.honorTotal);
  });

  test("mentor tanpa sesi selesai tidak punya baris honor", async () => {
    const mentor = await mentorAccount();
    const res = await request("GET", "/mentors/me/honor", { cookie: mentor.cookie });
    assert.deepEqual(res.body.data.rows, []);
  });
});

describe("lomba yang dibimbing (FR-65)", () => {
  test("memilih dan melepas lomba aktif", async () => {
    const mentor = await mentorAccount();
    const list = await request("GET", "/mentors/me/competitions", { cookie: mentor.cookie });
    const row = list.body.data.find((k: { id: string }) => k.id === w.event.id);
    assert.ok(row);
    assert.equal(row.selected, false);

    assert.equal((await request("POST", `/mentors/me/competitions/${w.event.id}`, { cookie: mentor.cookie })).status, 201);
    // Memilih dua kali tidak menggandakan baris.
    assert.equal((await request("POST", `/mentors/me/competitions/${w.event.id}`, { cookie: mentor.cookie })).status, 201);
    assert.equal(await prisma.mentorCompetition.count({ where: { mentorId: mentor.mentorId } }), 1);

    assert.equal((await request("DELETE", `/mentors/me/competitions/${w.event.id}`, { cookie: mentor.cookie })).status, 204);
    assert.equal((await request("DELETE", `/mentors/me/competitions/${w.event.id}`, { cookie: mentor.cookie })).status, 404);
  });

  test("lomba yang tidak ada ditolak", async () => {
    const mentor = await mentorAccount();
    assert.equal((await request("POST", "/mentors/me/competitions/tidak-ada", { cookie: mentor.cookie })).status, 404);
  });

  test("lomba dengan sesi terkonfirmasi tidak bisa dilepas", async () => {
    const mentor = await mentorAccount();
    const lobby = await createdLobby(w.host, w.event.id);
    const { sessionId } = await requestedSession(mentor, soon(3), { buyer: w.host, lobbyId: lobby.id });
    await request("POST", `/mentor-sessions/${sessionId}/accept`, { cookie: mentor.cookie, body: {} });

    const list = await request("GET", "/mentors/me/competitions", { cookie: mentor.cookie });
    assert.equal(list.body.data.find((k: { id: string }) => k.id === w.event.id).locked, true);
    assert.equal((await request("DELETE", `/mentors/me/competitions/${w.event.id}`, { cookie: mentor.cookie })).status, 409);
  });

  test("lomba yang sudah berakhir otomatis dilepas", async () => {
    const mentor = await mentorAccount();
    await prisma.mentorCompetition.create({ data: { mentorId: mentor.mentorId, kegiatanId: w.event.id } });
    await prisma.kegiatan.update({ where: { id: w.event.id }, data: { visibleUntil: new Date(Date.now() - HOUR) } });
    const list = await request("GET", "/mentors/me/competitions", { cookie: mentor.cookie });
    assert.equal(list.body.data.some((k: { id: string }) => k.id === w.event.id), false);
    assert.equal(await prisma.mentorCompetition.count({ where: { mentorId: mentor.mentorId } }), 0);
  });
});

describe("profil mentor (FR-75)", () => {
  test("membaca dan mengubah profil, termasuk rekening honor", async () => {
    const mentor = await mentorAccount();
    const before = await request("GET", "/mentors/me/profile", { cookie: mentor.cookie });
    assert.equal(before.status, 200);
    assert.equal(before.body.data.tier, "ACE");
    assert.equal(before.body.data.price, 80_000);
    assert.equal(before.body.data.bankComplete, false);

    const saved = await request("PATCH", "/mentors/me/profile", {
      cookie: mentor.cookie,
      body: {
        name: "Mentor Baru",
        bio: "Juara 1 UI/UX nasional 2025.",
        expertise: ["UI/UX", "Pitch Deck"],
        bankName: "Bank Contoh",
        bankAccountNo: "1234561058",
        bankAccountHolder: "Mentor Baru",
      },
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.data.name, "Mentor Baru");
    assert.equal(saved.body.data.bankComplete, true);
    assert.deepEqual(saved.body.data.expertise, ["UI/UX", "Pitch Deck"]);
    assert.equal((await prisma.user.findUnique({ where: { id: mentor.user.id } }))?.name, "Mentor Baru");
  });

  test("validasi: bio terlalu panjang, tautan bukan https, rekening setengah terisi, tier tidak boleh diubah", async () => {
    const mentor = await mentorAccount();
    const patch = (body: unknown) => request("PATCH", "/mentors/me/profile", { cookie: mentor.cookie, body });

    assert.equal((await patch({ bio: "x".repeat(201) })).status, 400);
    assert.equal((await patch({ meetUrl: "http://meet.google.com/abc" })).status, 400);
    assert.equal((await patch({ expertise: [] })).status, 400);
    assert.equal((await patch({})).status, 400);
    assert.equal((await patch({ tier: "VETERAN" })).status, 400, "tier hanya bisa diubah admin");

    const half = await patch({ bankName: "Bank Contoh" });
    assert.equal(half.status, 400);
    assert.ok(half.body.error.fields.bankAccountNo);
    assert.equal((await patch({ bankAccountNo: "12ab" })).status, 400);
  });
});
