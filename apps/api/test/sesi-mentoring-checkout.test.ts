// Checkout Sesi Mentoring (PRD v0.11: FR-25, FR-30 sampai FR-32, FR-34, FR-37, FR-72, FR-82).
// Transaksi ditautkan ke Mentoring, webhook mengaktifkan atau membatalkan, dan kupon Champion dipesan lalu dipakai.
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi } from "./helpers.js";
import { lobbyWorld } from "./lobby-helpers.js";
import { paymentSignature } from "../src/services/membership.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  admin = await createUser({ role: "ADMIN" });
  await prisma.plan.upsert({
    where: { code: "CHAMPION" },
    update: {},
    create: { code: "CHAMPION", name: "Champion", price: 75000, durationDays: 30, maxActiveLobbies: 5 },
  });
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ACE_PRICE = 80_000;
const COUPON = 50_000;

// Mentor yang sudah lengkap: kuota, topik, lomba, dan slot masa depan (FR-84).
async function readyMentor() {
  const account = await createUser({ role: "MENTOR", name: "Mentor Ace" });
  const mentor = await prisma.mentor.create({
    data: {
      userId: account.user.id,
      expertise: ["Business Plan"],
      bio: "Pernah membimbing belasan tim ke tingkat nasional.",
      meetUrl: "https://meet.google.com/abc-defg-hij",
      tier: "ACE",
      weeklyQuota: 5,
      topic1Key: "KENALAN_BRAINSTORM",
      topic2Key: "REVIEW_PROPOSAL",
    },
  });
  await prisma.mentorCompetition.create({ data: { mentorId: mentor.id, kegiatanId: w.event.id } });
  const start = new Date(Date.now() + 20 * DAY);
  await prisma.mentorSlot.create({ data: { mentorId: mentor.id, startsAt: start, endsAt: new Date(start.getTime() + HOUR) } });
  return { account, mentorId: mentor.id };
}

// Kupon Champion milik pengguna, seolah-olah dari pembelian Champion yang sudah Berhasil.
async function championCoupon(userId: string, expiresInDays = 30) {
  const plan = await prisma.plan.findUniqueOrThrow({ where: { code: "CHAMPION" } });
  const source = await prisma.transaction.create({
    data: { orderId: `TEST-${randomUUID()}`, userId, planId: plan.id, amount: 75000, status: "PAID", paidAt: new Date() },
  });
  return prisma.mentoringCoupon.create({
    data: { userId, amount: COUPON, sourceTransactionId: source.id, expiresAt: new Date(Date.now() + expiresInDays * DAY) },
  });
}

const checkout = (cookie: string, mentorId: string) =>
  request("POST", "/mentorings", { cookie, body: { mentorId } });

// Notifikasi webhook yang bertanda tangan benar untuk satu transaksi.
function webhookBody(orderId: string, amount: number, status: "settlement" | "deny" = "settlement") {
  const statusCode = "200";
  const grossAmount = String(amount);
  return {
    order_id: orderId,
    transaction_status: status,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: paymentSignature(orderId, statusCode, grossAmount),
  };
}
const sendWebhook = (body: unknown) => request("POST", "/payments/webhook", { body });

describe("POST /mentorings (checkout)", () => {
  test("tanpa kupon: membuat transaksi PENDING yang tertaut ke paket", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const res = await checkout(buyer.cookie, mentor.mentorId);

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const data = res.body.data;
    assert.match(data.orderId, /^VA-/);
    assert.match(data.paymentUrl, /^\/pembayaran\/simulasi\?order=VA-/);
    assert.equal(data.discount, 0);
    assert.equal(data.amount, ACE_PRICE);

    const trx = await prisma.transaction.findUniqueOrThrow({ where: { orderId: data.orderId } });
    assert.equal(trx.mentoringId, data.id);
    assert.equal(trx.planId, null);
    assert.equal(trx.status, "PENDING");
  });

  test("dengan kupon Champion: potongan 50.000 tercatat dan kupon dipesan untuk transaksi ini", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const coupon = await championCoupon(buyer.user.id);

    const res = await checkout(buyer.cookie, mentor.mentorId);
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.discount, COUPON);
    assert.equal(res.body.data.amount, ACE_PRICE - COUPON);

    const trx = await prisma.transaction.findUniqueOrThrow({ where: { orderId: res.body.data.orderId } });
    const reserved = await prisma.mentoringCoupon.findUniqueOrThrow({ where: { id: coupon.id } });
    assert.equal(reserved.usedByTransactionId, trx.id);
    assert.equal(reserved.usedAt, null);
  });

  test("pembelian aktif kedua ditolak dengan 409", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    assert.equal((await checkout(buyer.cookie, mentor.mentorId)).status, 201);
    const again = await checkout(buyer.cookie, mentor.mentorId);
    assert.equal(again.status, 409);
  });
});

describe("POST /payments/webhook untuk Sesi Mentoring", () => {
  test("settlement mengaktifkan paket, menandai kupon terpakai, dan tidak membuat langganan", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    await championCoupon(buyer.user.id);
    const created = (await checkout(buyer.cookie, mentor.mentorId)).body.data;

    const res = await sendWebhook(webhookBody(created.orderId, created.amount));
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const mentoring = await prisma.mentoring.findUniqueOrThrow({ where: { id: created.id } });
    assert.equal(mentoring.status, "ACTIVE");
    assert.ok(mentoring.activatedAt);
    const windowDays = (mentoring.messageDeadline!.getTime() - Date.now()) / DAY;
    assert.ok(windowDays > 29 && windowDays <= 30, `messageDeadline ${windowDays} hari`);

    const coupon = await prisma.mentoringCoupon.findFirstOrThrow({ where: { userId: buyer.user.id } });
    assert.ok(coupon.usedAt, "kupon harus ditandai terpakai");

    assert.equal(await prisma.subscription.count({ where: { userId: buyer.user.id } }), 0);
    const notes = await prisma.notification.count({ where: { userId: buyer.user.id, type: "MENTORING_ACTIVE" } });
    assert.equal(notes, 1);
  });

  test("deny membatalkan paket dan melepas kupon, sehingga pembeli bisa membeli lagi", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const coupon = await championCoupon(buyer.user.id);
    const created = (await checkout(buyer.cookie, mentor.mentorId)).body.data;

    const res = await sendWebhook(webhookBody(created.orderId, created.amount, "deny"));
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const mentoring = await prisma.mentoring.findUniqueOrThrow({ where: { id: created.id } });
    assert.equal(mentoring.status, "DIBATALKAN");
    const released = await prisma.mentoringCoupon.findUniqueOrThrow({ where: { id: coupon.id } });
    assert.equal(released.usedByTransactionId, null);
    assert.equal(released.usedAt, null);

    const again = await checkout(buyer.cookie, mentor.mentorId);
    assert.equal(again.status, 201, JSON.stringify(again.body));
    assert.equal(again.body.data.discount, COUPON, "kupon yang dilepas bisa dipesan lagi");
  });

  test("webhook yang sama dikirim dua kali tidak mengubah apa-apa", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const created = (await checkout(buyer.cookie, mentor.mentorId)).body.data;
    const body = webhookBody(created.orderId, created.amount);

    assert.equal((await sendWebhook(body)).status, 200);
    const second = await sendWebhook(body);
    assert.equal(second.status, 200);
    assert.equal(second.body.data.duplicate, true);

    const notes = await prisma.notification.count({ where: { userId: buyer.user.id, type: "MENTORING_ACTIVE" } });
    assert.equal(notes, 1);
  });
});

describe("sapuan kedaluwarsa", () => {
  test("pembelian yang tidak dibayar 24 jam dibatalkan saat pembeli membeli lagi", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const coupon = await championCoupon(buyer.user.id);
    const first = (await checkout(buyer.cookie, mentor.mentorId)).body.data;
    await prisma.transaction.update({
      where: { orderId: first.orderId },
      data: { createdAt: new Date(Date.now() - 25 * HOUR) },
    });

    const again = await checkout(buyer.cookie, mentor.mentorId);
    assert.equal(again.status, 201, JSON.stringify(again.body));

    const oldTrx = await prisma.transaction.findUniqueOrThrow({ where: { orderId: first.orderId } });
    assert.equal(oldTrx.status, "EXPIRED");
    const oldMentoring = await prisma.mentoring.findUniqueOrThrow({ where: { id: first.id } });
    assert.equal(oldMentoring.status, "DIBATALKAN");
    // Kupon dipesan ulang untuk pembelian baru, jadi potongannya tetap tercatat.
    assert.equal(again.body.data.discount, COUPON);
    const reserved = await prisma.mentoringCoupon.findUniqueOrThrow({ where: { id: coupon.id } });
    assert.equal(reserved.usedByTransactionId !== null, true);
  });
});

describe("riwayat dan admin untuk Sesi Mentoring", () => {
  test("riwayat pembeli menampilkan jenis SESI_MENTORING dan potongan", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    await championCoupon(buyer.user.id);
    const created = (await checkout(buyer.cookie, mentor.mentorId)).body.data;

    const res = await request("GET", "/membership/transactions", { cookie: buyer.cookie });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const row = res.body.data.find((t: { orderId: string }) => t.orderId === created.orderId);
    assert.ok(row, "transaksi harus ada di riwayat");
    assert.equal(row.jenis, "SESI_MENTORING");
    assert.equal(row.discount, COUPON);
    assert.equal(row.plan, null);
  });

  test("daftar transaksi admin tidak error untuk transaksi tanpa paket", async () => {
    const mentor = await readyMentor();
    const buyer = await createUser({});
    const created = (await checkout(buyer.cookie, mentor.mentorId)).body.data;

    const res = await request("GET", "/admin/transactions", { cookie: admin.cookie });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const row = res.body.data.find((t: { orderId: string }) => t.orderId === created.orderId);
    assert.ok(row);
    assert.equal(row.jenis, "SESI_MENTORING");
  });
});
