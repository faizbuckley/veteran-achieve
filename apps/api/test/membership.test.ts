import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  createUser, prisma, request, resetDb, seedBase, startApi, stopApi,
} from "./helpers.js";
import { paymentSignature } from "../src/services/membership.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let champion: { id: string };

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  champion = await prisma.plan.create({
    data: { code: "CHAMPION", name: "Champion", price: 75000, durationDays: 30, maxActiveLobbies: 5 },
  });
});

// Membuat notifikasi webhook yang valid untuk satu transaksi.
function webhookBody(orderId: string, amount: number, status: "settlement" | "deny" | "expire" = "settlement") {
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

async function checkoutAs(cookie: string, plan: "CAPTAIN" | "CHAMPION") {
  const res = await request("POST", "/membership/checkout", { cookie, body: { plan } });
  assert.equal(res.status, 201);
  return res.body.data as { orderId: string; amount: number; paymentUrl: string };
}

describe("GET /membership/me", () => {
  test("ditolak tanpa login", async () => {
    const res = await request("GET", "/membership/me");
    assert.equal(res.status, 401);
  });

  test("pengguna baru berada di paket gratis", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("GET", "/membership/me", { cookie });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.plan.code, "FREE");
    assert.deepEqual(res.body.data.coupons, []);
  });
});

describe("POST /membership/checkout", () => {
  test("membuat transaksi Pending dengan harga paket", async () => {
    const { cookie, user } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    assert.equal(order.amount, 29000);
    assert.match(order.paymentUrl, /^\/pembayaran\/simulasi\?order=VA-/);

    const trx = await prisma.transaction.findUnique({ where: { orderId: order.orderId } });
    assert.equal(trx?.status, "PENDING");
    assert.equal(trx?.userId, user.id);
  });

  test("paket tidak dikenal ditolak", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("POST", "/membership/checkout", { cookie, body: { plan: "SERGEANT" } });
    assert.equal(res.status, 400);
  });

  test("Captain ditolak untuk pengguna yang sudah Champion", async () => {
    const { cookie, user } = await createUser({ campusId: base.campus.id });
    const trx = await prisma.transaction.create({
      data: { orderId: "order-champion-aktif", userId: user.id, planId: champion.id, amount: 75000, status: "PAID" },
    });
    await prisma.subscription.create({
      data: {
        userId: user.id,
        planId: champion.id,
        startsAt: new Date(Date.now() - DAY),
        endsAt: new Date(Date.now() + 10 * DAY),
        transactionId: trx.id,
      },
    });
    const res = await request("POST", "/membership/checkout", { cookie, body: { plan: "CAPTAIN" } });
    assert.equal(res.status, 409);
  });
});

describe("POST /payments/webhook", () => {
  test("tanda tangan salah ditolak dan transaksi tetap Pending", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    const body = { ...webhookBody(order.orderId, 29000), signature_key: "salah" };
    const res = await request("POST", "/payments/webhook", { body });
    assert.equal(res.status, 401);
    const trx = await prisma.transaction.findUnique({ where: { orderId: order.orderId } });
    assert.equal(trx?.status, "PENDING");
  });

  test("settlement mengaktifkan Captain selama 30 hari", async () => {
    const { cookie, user } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    const res = await request("POST", "/payments/webhook", { body: webhookBody(order.orderId, 29000) });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "PAID");

    const sub = await prisma.subscription.findFirst({ where: { userId: user.id }, include: { plan: true } });
    assert.equal(sub?.plan.code, "PRO");
    const days = (sub!.endsAt.getTime() - sub!.startsAt.getTime()) / DAY;
    assert.ok(Math.abs(days - 30) < 0.01);

    const me = await request("GET", "/membership/me", { cookie });
    assert.equal(me.body.data.plan.code, "PRO");
  });

  test("notifikasi yang sama diproses sekali saja", async () => {
    const { cookie, user } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    const body = webhookBody(order.orderId, 29000);
    await request("POST", "/payments/webhook", { body });
    const again = await request("POST", "/payments/webhook", { body });
    assert.equal(again.status, 200);
    assert.equal(again.body.data.duplicate, true);
    assert.equal(await prisma.subscription.count({ where: { userId: user.id } }), 1);
  });

  test("nominal tidak sesuai ditolak dan transaksi tetap Pending", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    const res = await request("POST", "/payments/webhook", { body: webhookBody(order.orderId, 1000) });
    assert.equal(res.status, 400);
    const trx = await prisma.transaction.findUnique({ where: { orderId: order.orderId } });
    assert.equal(trx?.status, "PENDING");
  });

  test("deny menandai transaksi Gagal tanpa membuat langganan", async () => {
    const { cookie, user } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    await request("POST", "/payments/webhook", { body: webhookBody(order.orderId, 29000, "deny") });
    const trx = await prisma.transaction.findUnique({ where: { orderId: order.orderId } });
    assert.equal(trx?.status, "FAILED");
    assert.equal(await prisma.subscription.count({ where: { userId: user.id } }), 0);
  });

  test("Champion Berhasil menerbitkan kupon mentoring Rp50.000", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CHAMPION");
    await request("POST", "/payments/webhook", { body: webhookBody(order.orderId, 75000) });

    const me = await request("GET", "/membership/me", { cookie });
    assert.equal(me.body.data.plan.code, "CHAMPION");
    assert.equal(me.body.data.coupons.length, 1);
    assert.equal(me.body.data.coupons[0].amount, 50000);
  });
});

describe("POST /payments/simulate/:orderId", () => {
  test("simulasi berhasil mengaktifkan paket lewat jalur webhook", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    const res = await request("POST", `/payments/simulate/${order.orderId}`, { cookie, body: { outcome: "success" } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "PAID");
    // Notifikasi benar-benar lewat endpoint webhook, jadi tercatat sebagai WebhookEvent.
    const events = await prisma.webhookEvent.count({ where: { transaction: { orderId: order.orderId } } });
    assert.equal(events, 1);
  });

  test("pengguna lain tidak bisa mensimulasikan pembayaran orang lain", async () => {
    const owner = await createUser({ campusId: base.campus.id });
    const other = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(owner.cookie, "CAPTAIN");
    const res = await request("POST", `/payments/simulate/${order.orderId}`, { cookie: other.cookie, body: { outcome: "success" } });
    assert.equal(res.status, 404);
  });
});

describe("GET /membership/transactions/:orderId", () => {
  test("pemilik bisa membaca status, orang lain mendapat 404", async () => {
    const owner = await createUser({ campusId: base.campus.id });
    const other = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(owner.cookie, "CAPTAIN");

    const mine = await request("GET", `/membership/transactions/${order.orderId}`, { cookie: owner.cookie });
    assert.equal(mine.status, 200);
    assert.equal(mine.body.data.status, "PENDING");

    const theirs = await request("GET", `/membership/transactions/${order.orderId}`, { cookie: other.cookie });
    assert.equal(theirs.status, 404);
  });

  test("transaksi Pending lebih dari 24 jam menjadi Kedaluwarsa", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const order = await checkoutAs(cookie, "CAPTAIN");
    await prisma.transaction.update({
      where: { orderId: order.orderId },
      data: { createdAt: new Date(Date.now() - 2 * DAY) },
    });
    const res = await request("GET", `/membership/transactions/${order.orderId}`, { cookie });
    assert.equal(res.body.data.status, "EXPIRED");
  });
});

const DAY = 24 * 60 * 60 * 1000;
