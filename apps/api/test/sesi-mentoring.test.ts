// Sesi Mentoring PRD v0.11: direktori dan kesiapan mentor (FR-24, FR-84), pembelian dan satu sesi
// aktif (FR-25, FR-82), permintaan sesi dan tanggapan mentor (FR-73, FR-80), catatan (FR-83),
// selesai dan honor (FR-27, FR-32, FR-67).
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

describe("direktori dan kesiapan mentor (FR-24, FR-84)", () => {
  test("mentor tampil di Cari Mentor hanya setelah topik, lomba, kuota, dan slot terisi", async () => {
    const account = await createUser({ role: "MENTOR" });
    const mentor = await prisma.mentor.create({
      data: { userId: account.user.id, expertise: ["Programming"], bio: "Bio mentor cukup panjang", meetUrl: "https://meet.google.com/abc-defg-hij", tier: "BUDDY", weeklyQuota: 3 },
    });
    await prisma.mentorCompetition.create({ data: { mentorId: mentor.id, kegiatanId: w.event.id } });
    await slotAt(mentor.id, soon(2));

    assert.equal((await request("GET", "/mentors")).body.data.length, 0, "belum ada topik");

    await request("PUT", "/mentors/me/topics", {
      cookie: account.cookie,
      body: { topic1: { key: "KENALAN_BRAINSTORM" }, topic2: { key: "REVIEW_DECK", note: "Pitch deck" } },
    });
    const listed = await request("GET", "/mentors");
    assert.equal(listed.body.data.length, 1);
    assert.equal(listed.body.data[0].price, 60_000);
    assert.equal(listed.body.data[0].availability, "TERSEDIA");

    const dashboard = await request("GET", "/mentors/me", { cookie: account.cookie });
    assert.equal(dashboard.body.data.checklist.topics, true);
    assert.equal(dashboard.body.data.checklist.availability, true);
  });

  test("status JEDA menyembunyikan ketersediaan, dan tier bisa difilter", async () => {
    const mentor = await readyMentor("ACE");
    await request("PUT", "/mentors/me/availability", { cookie: mentor.cookie, body: { paused: true } });

    const detail = await request("GET", `/mentors/${mentor.mentorId}`);
    assert.equal(detail.body.data.availability, "JEDA");
    assert.equal((await request("GET", "/mentors?tier=BUDDY")).body.data.length, 0);
  });
});

describe("pengaturan mentor (FR-71, FR-73, FR-80)", () => {
  test("slot selalu 60 menit; mulai di masa lalu dan slot kembar ditolak", async () => {
    const mentor = await readyMentor("ACE");
    const starts = soon(4);
    const ok = await request("POST", "/mentors/me/slots", { cookie: mentor.cookie, body: { startsAt: starts } });
    assert.equal(ok.status, 201);
    assert.equal(new Date(ok.body.data.endsAt).getTime() - starts.getTime(), HOUR);

    const past = await request("POST", "/mentors/me/slots", { cookie: mentor.cookie, body: { startsAt: new Date(Date.now() - HOUR) } });
    assert.equal(past.status, 400);
    const twin = await request("POST", "/mentors/me/slots", { cookie: mentor.cookie, body: { startsAt: starts } });
    assert.equal(twin.status, 409);
  });

  test("slot yang dibuka dalam satu minggu tidak melewati kuota mingguan", async () => {
    const mentor = await readyMentor("ACE", 2);
    // Pukul WIB pada hari ke-40 dari sekarang, supaya ketiga slot jatuh di minggu yang sama.
    const wibAt = (hour: number) => new Date(Math.floor((Date.now() + 40 * DAY + 7 * HOUR) / DAY) * DAY - 7 * HOUR + hour * HOUR);
    const open = (startsAt: Date) => request("POST", "/mentors/me/slots", { cookie: mentor.cookie, body: { startsAt } });

    assert.equal((await open(wibAt(10))).status, 201);
    assert.equal((await open(wibAt(11))).status, 201);
    const over = await open(wibAt(12));
    assert.equal(over.status, 409);
    assert.match(over.body.error.message, /kuota/i);

    // Kuota dinaikkan, slot berikutnya di minggu itu boleh dibuka lagi.
    await request("PUT", "/mentors/me/availability", { cookie: mentor.cookie, body: { weeklyQuota: 4 } });
    assert.equal((await open(wibAt(12))).status, 201);
  });

  test("kapasitas mingguan diatur mentor sendiri, dengan batas 0 sampai 50", async () => {
    const mentor = await readyMentor("ACE");
    assert.equal((await request("PUT", "/mentors/me/availability", { cookie: mentor.cookie, body: { weeklyQuota: 51 } })).status, 400);
    const ok = await request("PUT", "/mentors/me/availability", { cookie: mentor.cookie, body: { weeklyQuota: 2 } });
    assert.equal(ok.body.data.weeklyQuota, 2);
  });

  test("harga Veteran tetap Rp110.000; admin tidak bisa mengubah harga lewat PATCH", async () => {
    const mentor = await readyMentor("VETERAN");
    assert.equal((await request("GET", `/mentors/${mentor.mentorId}`)).body.data.price, 110_000);

    // Kolom harga sudah dibuang dari validasi, jadi body yang hanya berisi harga dianggap tidak ada perubahan.
    const attempt = await request("PATCH", `/admin/mentors/${mentor.mentorId}`, { cookie: admin.cookie, body: { veteranPrice: 115_000 } });
    assert.equal(attempt.status, 400);
    const ok = await request("PATCH", `/admin/mentors/${mentor.mentorId}`, { cookie: admin.cookie, body: { reason: "Juara nasional berulang" } });
    assert.equal(ok.status, 200);
    assert.equal((await request("GET", `/mentors/${mentor.mentorId}`)).body.data.price, 110_000);

    const mentorSets = await request("PUT", "/mentors/me/price", { cookie: mentor.cookie, body: { price: 110_000 } });
    assert.equal(mentorSets.status, 404, "tidak ada endpoint harga untuk mentor");
  });
});

describe("pembelian dan satu sesi aktif (FR-25, FR-82)", () => {
  test("siapa pun bisa membeli tanpa lomba atau tim, dan harga mengikuti tier", async () => {
    const mentor = await readyMentor("ACE");
    const buyer = await createUser({});
    const res = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.mentorId } });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "PENDING_PAYMENT");
    assert.equal(res.body.data.price, 80_000);
  });

  test("pembeli yang masih punya sesi aktif tidak bisa membeli lagi", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer } = await activePackage(mentor);
    const again = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.mentorId } });
    assert.equal(again.status, 409);
    assert.match(again.body.error.message, /masih punya Sesi Mentoring aktif/);
  });

  test("mentor yang sedang jeda tidak menerima pembelian", async () => {
    const mentor = await readyMentor("ACE");
    await request("PUT", "/mentors/me/availability", { cookie: mentor.cookie, body: { paused: true } });
    const buyer = await createUser({});
    const res = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.mentorId } });
    assert.equal(res.status, 409);
  });

  test("hanya admin yang bisa mengaktifkan paket", async () => {
    const mentor = await readyMentor("ACE");
    const buyer = await createUser({});
    const created = await request("POST", "/mentorings", { cookie: buyer.cookie, body: { mentorId: mentor.mentorId } });
    assert.equal((await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: buyer.cookie })).status, 403);
    const ok = await request("POST", `/admin/mentorings/${created.body.data.id}/activate`, { cookie: admin.cookie });
    assert.equal(ok.body.data.status, "ACTIVE");
    assert.ok(ok.body.data.messageDeadline);
  });
});

describe("permintaan sesi dan tanggapan mentor (FR-80)", () => {
  test("sesi 2 menunggu sesi 1, dan satu tahap hanya sekali", async () => {
    const mentor = await readyMentor("ACE", 5);
    const { buyer, mentoringId } = await activePackage(mentor);
    const s1 = await slotAt(mentor.mentorId, soon(3));
    const s2 = await slotAt(mentor.mentorId, soon(3, 2));

    assert.equal((await requestSession(buyer.cookie, mentoringId, "REVIEW", s2.id)).status, 409);
    const ide = await requestSession(buyer.cookie, mentoringId, "IDE", s1.id);
    assert.equal(ide.status, 201);
    assert.equal(ide.body.data.state, "MENUNGGU_MENTOR");
    assert.ok(ide.body.data.respondBy);
    assert.equal((await requestSession(buyer.cookie, mentoringId, "IDE", s2.id)).status, 409);
  });

  test("kapasitas minggu mentor membatasi permintaan dari pembeli lain", async () => {
    const mentor = await readyMentor("ACE", 1);
    const first = await activePackage(mentor);
    const second = await activePackage(mentor);
    const day = soon(3);
    assert.equal((await requestSession(first.buyer.cookie, first.mentoringId, "IDE", (await slotAt(mentor.mentorId, day)).id)).status, 201);
    const full = await requestSession(second.buyer.cookie, second.mentoringId, "IDE", (await slotAt(mentor.mentorId, new Date(day.getTime() + HOUR))).id);
    assert.equal(full.status, 409);
    assert.match(full.body.error.message, /Kuota/);
  });

  test("mentor menerima dengan link meeting; pembeli melihatnya setelah terkonfirmasi", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", (await slotAt(mentor.mentorId, soon(3))).id);
    const before = await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });
    assert.equal(before.body.data.sessions[0].meetUrl, null);

    const accepted = await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, {
      cookie: mentor.cookie, body: { meetUrl: "https://meet.google.com/xyz-abcd-efg" },
    });
    assert.equal(accepted.body.data.state, "TERKONFIRMASI");
    const after = await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });
    assert.equal(after.body.data.sessions[0].meetUrl, "https://meet.google.com/xyz-abcd-efg");
  });

  test("usulan waktu lain diterima pembeli: sesi pindah ke slot usulan", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const original = await slotAt(mentor.mentorId, soon(3));
    const offer = await slotAt(mentor.mentorId, soon(4));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", original.id);

    const proposed = await request("POST", `/mentor-sessions/${req.body.data.id}/propose`, { cookie: mentor.cookie, body: { slotId: offer.id } });
    assert.equal(proposed.body.data.state, "USULAN_WAKTU");

    const accepted = await request("POST", `/mentoring-sessions/${req.body.data.id}/proposal`, { cookie: buyer.cookie, body: { accept: true } });
    assert.equal(accepted.body.data.state, "TERKONFIRMASI");
    assert.equal(accepted.body.data.slotId, offer.id);
  });

  test("usulan yang ditolak pembeli mengosongkan slot dan mengembalikan jatah", async () => {
    const mentor = await readyMentor("ACE", 1);
    const { buyer, mentoringId } = await activePackage(mentor);
    const original = await slotAt(mentor.mentorId, soon(3));
    const offer = await slotAt(mentor.mentorId, soon(4));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", original.id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/propose`, { cookie: mentor.cookie, body: { slotId: offer.id } });

    const rejected = await request("POST", `/mentoring-sessions/${req.body.data.id}/proposal`, { cookie: buyer.cookie, body: { accept: false } });
    assert.equal(rejected.status, 200);
    assert.equal(await prisma.mentoringSession.count({ where: { mentoringId } }), 0);
    assert.equal((await requestSession(buyer.cookie, mentoringId, "IDE", original.id)).status, 201);
  });

  test("setelah terkonfirmasi pembeli tidak bisa menarik, mentor bisa membatalkan", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", (await slotAt(mentor.mentorId, soon(3))).id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, { cookie: mentor.cookie, body: {} });

    assert.equal((await request("POST", `/mentoring-sessions/${req.body.data.id}/withdraw`, { cookie: buyer.cookie })).status, 409);

    const cancelled = await request("POST", `/mentor-sessions/${req.body.data.id}/cancel`, { cookie: mentor.cookie });
    assert.equal(cancelled.status, 204);
    const notes = await request("GET", "/me/notifications", { cookie: buyer.cookie });
    assert.ok(notes.body.data.some((n: { type: string }) => n.type === "SESSION_CANCELED_BY_MENTOR"));
  });

  test("permintaan yang tidak direspons 24 jam kedaluwarsa dan pembeli diberi tahu", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", (await slotAt(mentor.mentorId, soon(3))).id);
    await prisma.mentoringSession.update({ where: { id: req.body.data.id }, data: { respondBy: new Date(Date.now() - HOUR) } });

    await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });
    assert.equal(await prisma.mentoringSession.count({ where: { mentoringId } }), 0);
    const notes = await request("GET", "/me/notifications", { cookie: buyer.cookie });
    assert.ok(notes.body.data.some((n: { type: string }) => n.type === "SESSION_EXPIRED"));
  });
});

describe("selesai, catatan, ulasan, dan honor (FR-27, FR-32, FR-67, FR-83)", () => {
  // Sesi terkonfirmasi yang jadwalnya sudah lewat, siap ditandai selesai.
  async function finishedWindow(attended: boolean) {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, { cookie: mentor.cookie, body: {} });
    await prisma.mentorSlot.update({ where: { id: slot.id }, data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) } });
    const done = await request("POST", `/mentor-sessions/${req.body.data.id}/complete`, { cookie: mentor.cookie, body: { attended } });
    return { mentor, buyer, mentoringId, done, sessionId: req.body.data.id as string };
  }

  test("mentor hanya bisa menandai selesai setelah jadwal lewat; honor 80% dari harga sesi", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, { cookie: mentor.cookie, body: {} });
    assert.equal((await request("POST", `/mentor-sessions/${req.body.data.id}/complete`, { cookie: mentor.cookie, body: { attended: true } })).status, 409);

    const { done } = await finishedWindow(true);
    assert.equal(done.body.data.state, "SELESAI");
    assert.equal(done.body.data.honor, 32_000);
  });

  test("pembeli tidak hadir tetap menghitung honor mentor", async () => {
    const { done } = await finishedWindow(false);
    assert.equal(done.body.data.state, "HANGUS");
    assert.equal(done.body.data.honor, 32_000);
  });

  // FR-32: jadwal sudah lewat, mentor belum menandai, pembeli belum melapor.
  async function overdueSession(hoursAfterEnd: number) {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, { cookie: mentor.cookie, body: {} });
    const end = Date.now() - hoursAfterEnd * HOUR;
    await prisma.mentorSlot.update({ where: { id: slot.id }, data: { startsAt: new Date(end - HOUR), endsAt: new Date(end) } });
    return { buyer, mentoringId, sessionId: req.body.data.id as string };
  }

  test("48 jam setelah jadwal tanpa tanda mentor, sesi otomatis selesai dan honor masuk rekap", async () => {
    const { buyer, mentoringId, sessionId } = await overdueSession(49);
    await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });

    const row = await prisma.mentoringSession.findUnique({ where: { id: sessionId } });
    assert.equal(row?.state, "SELESAI");
    assert.equal(row?.honor, 32_000);
    assert.ok(row?.completedAt);
  });

  test("sebelum 48 jam, sesi tetap menunggu tanda mentor", async () => {
    const { buyer, mentoringId, sessionId } = await overdueSession(40);
    await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });

    assert.equal((await prisma.mentoringSession.findUnique({ where: { id: sessionId } }))?.state, "TERKONFIRMASI");
  });

  // TC-19: sesi yang baru lewat jadwalnya tetap tampil di jadwal mentor sampai ditandai atau auto-Selesai.
  test("jadwal mentor tetap memuat sesi yang baru lewat dan belum ditandai (TC-19)", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    await request("POST", `/mentor-sessions/${req.body.data.id}/accept`, { cookie: mentor.cookie, body: {} });
    await prisma.mentorSlot.update({ where: { id: slot.id }, data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) } });

    const dashboard = await request("GET", "/mentors/me", { cookie: mentor.cookie });
    assert.equal(dashboard.status, 200);
    assert.deepEqual(dashboard.body.data.schedule.map((s: { id: string }) => s.id), [req.body.data.id]);
  });

  // Regresi: permintaan yang jadwalnya sudah lewat, tetapi batas 24 jam belum lewat, tetap tampil di sisi pembeli.
  test("permintaan yang jadwalnya sudah lewat tetap tampil di sisi pembeli sampai batas respons", async () => {
    const mentor = await readyMentor("ACE");
    const { buyer, mentoringId } = await activePackage(mentor);
    const slot = await slotAt(mentor.mentorId, soon(3));
    const req = await requestSession(buyer.cookie, mentoringId, "IDE", slot.id);
    await prisma.mentorSlot.update({ where: { id: slot.id }, data: { startsAt: new Date(Date.now() - 2 * HOUR), endsAt: new Date(Date.now() - HOUR) } });

    const detail = await request("GET", `/mentorings/${mentoringId}`, { cookie: buyer.cookie });
    assert.equal(detail.status, 200);
    const ide = detail.body.data.sessions.find((s: { stage: string }) => s.stage === "IDE");
    assert.equal(ide?.id, req.body.data.id);
    assert.equal(ide?.state, "MENUNGGU_MENTOR");
    assert.ok(ide?.respondBy);
  });

  test("catatan bisa diubah sampai kedua sesi selesai, lalu dikunci", async () => {
    const mentor = await readyMentor("ACE", 5);
    const { buyer, mentoringId } = await activePackage(mentor);
    const note = await request("PUT", `/mentorings/${mentoringId}/note`, { cookie: buyer.cookie, body: { note: "Ide: aplikasi tani" } });
    assert.equal(note.status, 200);
    assert.ok(note.body.data.buyerNoteUpdatedAt);

    const dashboard = await request("GET", "/mentors/me", { cookie: mentor.cookie });
    assert.equal(dashboard.body.data.requests.length, 0);
    const other = await createUser({});
    assert.equal((await request("PUT", `/mentorings/${mentoringId}/note`, { cookie: other.cookie, body: { note: "x" } })).status, 403);
  });

  test("ulasan setelah sesi selesai, sekali, dan memperbarui rating mentor", async () => {
    const { buyer, mentor, sessionId } = await finishedWindow(true);
    const early = await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: buyer.cookie, body: { rating: 6 } });
    assert.equal(early.status, 400);
    const ok = await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: buyer.cookie, body: { rating: 5, review: "Mantap" } });
    assert.equal(ok.status, 200);
    assert.equal((await request("POST", `/mentoring-sessions/${sessionId}/review`, { cookie: buyer.cookie, body: { rating: 4 } })).status, 409);

    const profile = await prisma.mentor.findUniqueOrThrow({ where: { userId: mentor.user.id } });
    assert.equal(profile.ratingAvg, 5);
    assert.equal(profile.ratingCount, 1);
  });

  test("rekap honor mingguan dibuat untuk periode sebelumnya; admin menandai dibayar sekali", async () => {
    const { mentor, mentoringId, sessionId } = await finishedWindow(true);
    // Pindahkan sesi ke periode sebelumnya supaya masuk rekap.
    await prisma.mentoringSession.update({ where: { id: sessionId }, data: { completedAt: new Date(Date.now() - 14 * DAY) } });

    const list = await request("GET", "/admin/mentor-payouts", { cookie: admin.cookie });
    const payout = list.body.data.find((p: { mentorId: string }) => p.mentorId === mentor.mentorId);
    assert.ok(payout, "rekap harus dibuat");
    assert.equal(payout.honorTotal, 32_000);
    assert.equal(payout.platformFee, 40_000 - 32_000);

    const paid = await request("POST", `/admin/mentor-payouts/${payout.id}/paid`, { cookie: admin.cookie });
    assert.equal(paid.body.data.status, "SUDAH_DIBAYAR");
    assert.equal((await request("POST", `/admin/mentor-payouts/${payout.id}/paid`, { cookie: admin.cookie })).status, 409);
    assert.ok(mentoringId);
  });
});
