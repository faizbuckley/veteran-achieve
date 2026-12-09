// Panel Admin: ringkasan, mentor, pengguna, transaksi, dan filter tambahan di route admin lama.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Role } from "@prisma/client";
import {
  createLomba, createUser, prisma, request, resetDb, seedBase, startApi, stopApi, type Account,
} from "./helpers.js";
import { homeFor } from "../src/routes/auth.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Account;
let student: Account;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: Role.ADMIN, name: "Admin Satu" });
  student = await createUser({ campusId: base.campus.id, name: "Rina Maharani" });
});

async function makeMentor(name: string, tier: "BUDDY" | "ACE" | "VETERAN" = "BUDDY") {
  const account = await createUser({ role: Role.MENTOR, name });
  const mentor = await prisma.mentor.create({
    data: { userId: account.user.id, expertise: ["Data"], bio: "Bio", meetUrl: "https://meet.google.com/abc", tier },
  });
  return { account, mentor };
}

async function makeTransaction(orderId: string, status: "PENDING" | "PAID" | "FAILED", createdAt = new Date()) {
  return prisma.transaction.create({
    data: {
      orderId,
      userId: student.user.id,
      planId: base.pro.id,
      amount: 29000,
      status,
      createdAt,
      paidAt: status === "PAID" ? new Date() : null,
    },
  });
}

describe("akses Panel Admin", () => {
  for (const path of ["/admin/overview", "/admin/mentors", "/admin/users", "/admin/transactions"]) {
    test(`${path} ditolak untuk non-admin`, async () => {
      assert.equal((await request("GET", path)).status, 401);
      assert.equal((await request("GET", path, { cookie: student.cookie })).status, 403);
    });
  }
});

async function makeSubmission(title: string, category: string | null) {
  const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return prisma.competitionSubmission.create({
    data: {
      status: "MENUNGGU", firstName: "Nadia", lastName: "Putri", company: "HIMA SI", workEmail: `${title.replace(/\W+/g, "-").toLowerCase()}@example.com`,
      phone: "081234567890", title, organizer: "HIMA Sistem Informasi", tingkat: "NASIONAL", description: "Deskripsi",
      registrationOpenAt: new Date(), announcementAt: deadline, emailTokenHash: `token-${title}`,
      emailTokenExpiresAt: deadline,
      tracks: {
        create: [
          { name: "Utama", category, requirements: "Mahasiswa aktif", minMembers: 1, maxMembers: 3, mode: "ONLINE", deadline, registerUrl: "https://example.com" },
        ],
      },
    },
  });
}

describe("GET /admin/overview", () => {
  test("menghitung metrik, antrean, kategori, dan pembayaran bulan ini", async () => {
    await prisma.mentorApplication.create({
      data: {
        email: "calon@example.com", fullName: "Sari Wulandari", whatsapp: "081234567890", currentStatus: "BEKERJA",
        motivation: "x".repeat(60), achievements: [], availability: "Sen", meetUrl: "https://meet.google.com/x",
        consent: true, fields: ["Data", "Riset"], company: "Logistik Nusantara",
      },
    });
    await createLomba(admin.user.id, base.category.id);
    await createLomba(admin.user.id, base.category.id, { published: false, title: "Draf Lomba" });
    await makeSubmission("UI/UX Sprint Nusantara", base.category.name);
    await makeSubmission("Kategori Baru", "Kategori yang belum ada");
    await makeTransaction("VA-paid", "PAID");
    await makeTransaction("VA-failed", "FAILED");

    const res = await request("GET", "/admin/overview", { cookie: admin.cookie });
    assert.equal(res.status, 200);
    const data = res.body.data;
    assert.equal(data.period, "month");
    assert.deepEqual(data.metrics.activeLomba, { value: 1, previous: 0 });
    assert.deepEqual(data.metrics.queue, { total: 3, lomba: 2, mentor: 1, results: 0 });
    assert.deepEqual(data.categories, [{ id: base.category.id, name: "Programming", count: 1 }]);
    assert.deepEqual(data.payments, { total: 29000, count: 1, failed24h: 1 });

    assert.equal(data.queue.mentor[0].fullName, "Sari Wulandari");
    const byTitle = Object.fromEntries(
      data.queue.lomba.map((s: { title: string; suggestedCategoryId: number | null }) => [s.title, s.suggestedCategoryId]),
    );
    assert.equal(byTitle["UI/UX Sprint Nusantara"], base.category.id);
    assert.equal(byTitle["Kategori Baru"], null);

    // Admin dan mahasiswa dari beforeEach adalah pengguna baru bulan ini.
    assert.equal(data.trend.unit, "month");
    assert.equal(data.trend.buckets.length, 6);
    assert.equal(data.trend.buckets.at(-1).users, 2);
    assert.deepEqual(data.trend.users, { current: 2, previous: 0 });
  });

  test("periode 7 hari dan 3 bulan memakai ember harian dan mingguan", async () => {
    const week = await request("GET", "/admin/overview?period=7d", { cookie: admin.cookie });
    assert.equal(week.status, 200);
    assert.equal(week.body.data.trend.unit, "day");
    assert.equal(week.body.data.trend.buckets.length, 7);
    assert.equal(week.body.data.trend.buckets.at(-1).users, 2);

    const quarter = await request("GET", "/admin/overview?period=3m", { cookie: admin.cookie });
    assert.equal(quarter.body.data.trend.unit, "week");
    assert.equal(quarter.body.data.trend.buckets.length, 13);

    const invalid = await request("GET", "/admin/overview?period=tahun", { cookie: admin.cookie });
    assert.equal(invalid.status, 400);
  });

  test("tim terkunci, sesi hari ini, dan klaim hasil masuk ke overview", async () => {
    const lomba = await createLomba(admin.user.id, base.category.id, { tipePeserta: "TIM", teamSizeMax: 3 });
    const track = await prisma.kegiatanTrack.create({
      data: { kegiatanId: lomba.id, name: "Utama", minMembers: 2, maxMembers: 3 },
    });
    const lobby = await prisma.lobby.create({
      data: {
        kegiatanId: lomba.id, trackId: track.id, hostId: student.user.id, teamName: "Tim Arus Kota", slots: 2,
        rolesNeeded: ["Data"], inviteCode: "arus-kota", status: "LOCKED",
      },
    });
    await prisma.teamReport.create({
      data: { lobbyId: lobby.id, kegiatanId: lomba.id, kind: "RESULT", rank: "JUARA_2", reportedById: student.user.id },
    });

    const { mentor } = await makeMentor("Dimas Pratama", "ACE");
    const startsAt = new Date();
    const slot = await prisma.mentorSlot.create({
      data: { mentorId: mentor.id, startsAt, endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000) },
    });
    const mentoring = await prisma.mentoring.create({
      data: { lobbyId: lobby.id, mentorId: mentor.id, tier: "ACE", price: 80000, status: "ACTIVE", createdById: student.user.id },
    });
    await prisma.mentoringSession.create({
      data: {
        mentoringId: mentoring.id, stage: "IDE", slotId: slot.id, mentorId: mentor.id, bookedById: student.user.id,
        state: "TERKONFIRMASI",
      },
    });

    const res = await request("GET", "/admin/overview?period=7d", { cookie: admin.cookie });
    const data = res.body.data;
    assert.deepEqual(data.metrics.teamsFormed, { value: 1, previous: 0 });
    assert.deepEqual(data.trend.teams, { current: 1, previous: 0 });
    assert.deepEqual(data.metrics.sessions, { open: 1, today: 1 });
    assert.equal(data.metrics.queue.results, 1);
    assert.equal(data.queue.results[0].teamName, "Tim Arus Kota");
    assert.equal(data.queue.results[0].rank, "JUARA_2");

    const [today] = data.sessions.today;
    assert.equal(today.participant, "Rina Maharani");
    assert.equal(today.team, "Tim Arus Kota");
    assert.equal(today.mentor, "Dimas Pratama");
    assert.equal(data.sessions.days.length, 7);
    assert.equal(data.sessions.days.reduce((sum: number, d: { count: number }) => sum + d.count, 0), 1);
  });
});

describe("Mentor & tier", () => {
  test("daftar mentor bisa difilter tier, nonaktif, dan nama", async () => {
    await makeMentor("Dimas Pratama", "ACE");
    const { mentor } = await makeMentor("Fajar Nugroho", "BUDDY");
    await prisma.mentor.update({ where: { id: mentor.id }, data: { active: false } });

    const all = await request("GET", "/admin/mentors", { cookie: admin.cookie });
    assert.equal(all.status, 200);
    assert.equal(all.body.meta.total, 2);
    const ace = await request("GET", "/admin/mentors?tier=ACE", { cookie: admin.cookie });
    assert.deepEqual(ace.body.data.map((m: { name: string }) => m.name), ["Dimas Pratama"]);
    assert.equal(ace.body.data[0].price, 80000);
    const inactive = await request("GET", "/admin/mentors?active=false", { cookie: admin.cookie });
    assert.deepEqual(inactive.body.data.map((m: { name: string }) => m.name), ["Fajar Nugroho"]);
    const search = await request("GET", "/admin/mentors?q=dimas", { cookie: admin.cookie });
    assert.equal(search.body.meta.total, 1);
  });

  test("menonaktifkan mentor butuh catatan", async () => {
    const { mentor } = await makeMentor("Ayu Lestari");
    const missing = await request("PATCH", `/admin/mentors/${mentor.id}`, { cookie: admin.cookie, body: { active: false } });
    assert.equal(missing.status, 400);
    const ok = await request("PATCH", `/admin/mentors/${mentor.id}`, {
      cookie: admin.cookie,
      body: { active: false, note: "Tidak hadir dua kali" },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.active, false);
    const back = await request("PATCH", `/admin/mentors/${mentor.id}`, { cookie: admin.cookie, body: { active: true } });
    assert.equal(back.body.data.active, true);
  });
});

describe("Pengguna & akses", () => {
  test("daftar pengguna memuat peran dan paket", async () => {
    await makeMentor("Dimas Pratama", "ACE");
    const res = await request("GET", "/admin/users?q=rina", { cookie: admin.cookie });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.deepEqual(res.body.data[0].roles, ["PARTICIPANT"]);
    assert.equal(res.body.data[0].plan.code, "FREE");

    const mentors = await request("GET", "/admin/users?role=MENTOR", { cookie: admin.cookie });
    assert.equal(mentors.body.data[0].mentorTier, "ACE");
  });

  test("memberi dan mencabut peran admin, tapi tidak untuk diri sendiri", async () => {
    const grant = await request("PUT", `/admin/users/${student.user.id}/admin`, { cookie: admin.cookie, body: { admin: true } });
    assert.equal(grant.status, 200);
    assert.ok(grant.body.data.roles.includes("ADMIN"));
    const revoke = await request("PUT", `/admin/users/${student.user.id}/admin`, { cookie: admin.cookie, body: { admin: false } });
    assert.ok(!revoke.body.data.roles.includes("ADMIN"));
    const self = await request("PUT", `/admin/users/${admin.user.id}/admin`, { cookie: admin.cookie, body: { admin: false } });
    assert.equal(self.status, 400);
  });
});

describe("Monitoring transaksi", () => {
  test("daftar, filter, pencarian, dan Pending lama menjadi Kedaluwarsa", async () => {
    await makeTransaction("VA-1", "PAID");
    await makeTransaction("VA-2", "PENDING", new Date(Date.now() - 25 * 60 * 60 * 1000));
    const all = await request("GET", "/admin/transactions", { cookie: admin.cookie });
    assert.equal(all.status, 200);
    assert.equal(all.body.meta.total, 2);
    const expired = await request("GET", "/admin/transactions?status=EXPIRED", { cookie: admin.cookie });
    assert.deepEqual(expired.body.data.map((t: { orderId: string }) => t.orderId), ["VA-2"]);
    const search = await request("GET", "/admin/transactions?q=rina", { cookie: admin.cookie });
    assert.equal(search.body.meta.total, 2);
  });

  test("detail memuat webhook", async () => {
    const trx = await makeTransaction("VA-9", "FAILED");
    await prisma.webhookEvent.create({
      data: { eventKey: "VA-9:deny:200", transactionId: trx.id, signatureValid: true, payload: { transaction_status: "deny" } },
    });
    const res = await request("GET", "/admin/transactions/VA-9", { cookie: admin.cookie });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.webhooks[0].status, "deny");
    assert.ok(res.body.data.lastWebhookAt);
    assert.equal((await request("GET", "/admin/transactions/tidak-ada", { cookie: admin.cookie })).status, 404);
  });
});

describe("filter tambahan route admin lama", () => {
  test("kegiatan bisa difilter status dan memuat jumlah per jenis", async () => {
    await createLomba(admin.user.id, base.category.id, { title: "Aktif" });
    await createLomba(admin.user.id, base.category.id, { title: "Draf", published: false });
    await createLomba(admin.user.id, base.category.id, { title: "Lewat", visibleUntil: new Date(Date.now() - 86_400_000) });
    const draf = await request("GET", "/admin/kegiatan?jenis=LOMBA&status=DRAF", { cookie: admin.cookie });
    assert.deepEqual(draf.body.data.map((k: { title: string }) => k.title), ["Draf"]);
    const selesai = await request("GET", "/admin/kegiatan?status=SELESAI", { cookie: admin.cookie });
    assert.deepEqual(selesai.body.data.map((k: { title: string }) => k.title), ["Lewat"]);
    assert.deepEqual(draf.body.meta.counts, { LOMBA: 3, SEMINAR: 0 });
  });

  test("pengajuan mentor bisa dicari nama", async () => {
    for (const fullName of ["Sari Wulandari", "Bagas Pratama"]) {
      await prisma.mentorApplication.create({
        data: {
          email: `${fullName.split(" ")[0]}@example.com`, fullName, whatsapp: "081234567890", currentStatus: "MAHASISWA",
          motivation: "x".repeat(60), achievements: [], availability: "Sen", meetUrl: "https://meet.google.com/x", consent: true,
        },
      });
    }
    const res = await request("GET", "/admin/mentor-applications?q=bagas", { cookie: admin.cookie });
    assert.deepEqual(res.body.data.map((a: { fullName: string }) => a.fullName), ["Bagas Pratama"]);
  });

  test("rekap honor memuat tier dan jumlah sesi", async () => {
    const { mentor } = await makeMentor("Laras Putri", "ACE");
    await prisma.mentorPayout.create({
      data: { mentorId: mentor.id, periodStart: new Date("2026-11-13"), periodEnd: new Date("2026-11-20"), gross: 40000, platformFee: 8000, honorTotal: 32000 },
    });
    const res = await request("GET", "/admin/mentor-payouts", { cookie: admin.cookie });
    assert.equal(res.status, 200);
    assert.equal(res.body.data[0].mentorTier, "ACE");
    assert.equal(res.body.data[0].sessionCount, 0);
  });
});

describe("tujuan setelah login", () => {
  test("admin ke Panel Admin, pengguna lain ke Beranda", async () => {
    assert.equal(await homeFor(admin.user.id), "/admin");
    assert.equal(await homeFor(student.user.id), "/beranda");
  });
});
