// Membership Contender dan Champion (PRD v0.11: FR-29 sampai FR-34, FR-69, FR-72).
// Aktif hanya dari webhook Berhasil (FR-32); pembayaran di MVP lewat simulasi internal (FR-30, FR-31).
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { env } from "../lib/env.js";
import { AppError, badRequest, conflict, notFound, unauthorized } from "../lib/errors.js";
import { getActivePlan } from "./plan.js";
import { notify } from "./notify.js";

// Batas memesan kedua Sesi Mentoring sejak aktif (FR-32). Sama dengan MESSAGE_WINDOW_MS di services/mentoring.ts.
const MENTORING_WINDOW_DAYS = 30;
type Db = Prisma.TransactionClient | typeof prisma;

// Kode di tabel Plan. Contender memakai kode PRO (lihat seed), Champion kode CHAMPION.
const PLAN_CODE = { CAPTAIN: "PRO", CHAMPION: "CHAMPION" } as const;
const CHAMPION_CODE = "CHAMPION";
export const CHAMPION_COUPON_AMOUNT = 50_000;
const COUPON_DAYS = 30;
// Transaksi yang belum dibayar lebih dari 24 jam menjadi Kedaluwarsa (FR-31).
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

export const checkoutInput = z.object({ plan: z.enum(["CAPTAIN", "CHAMPION"]) });
export const simulateInput = z.object({ outcome: z.enum(["success", "failure"]) });

const webhookInput = z.object({
  order_id: z.string().min(1),
  transaction_status: z.enum(["pending", "settlement", "capture", "deny", "cancel", "expire"]),
  status_code: z.string().min(1),
  gross_amount: z.string().regex(/^\d+(\.\d+)?$/),
  signature_key: z.string().min(1),
});

// Mapping status gateway ke status transaksi. Pending tidak mengubah apa-apa.
const NEXT_STATUS = {
  settlement: "PAID",
  capture: "PAID",
  deny: "FAILED",
  cancel: "FAILED",
  expire: "EXPIRED",
  pending: null,
} as const;

// Tanda tangan gaya Midtrans: sha512(order_id + status_code + gross_amount + secret).
export function paymentSignature(orderId: string, statusCode: string, grossAmount: string) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${env.PAYMENT_WEBHOOK_SECRET}`)
    .digest("hex");
}

export function isValidSignature(orderId: string, statusCode: string, grossAmount: string, provided: string) {
  if (!env.PAYMENT_WEBHOOK_SECRET) return false; // tanpa secret, semua webhook ditolak
  const expected = Buffer.from(paymentSignature(orderId, statusCode, grossAmount));
  const actual = Buffer.from(provided);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function listPlans() {
  const plans = await prisma.plan.findMany({
    where: { code: { in: ["FREE", PLAN_CODE.CAPTAIN, PLAN_CODE.CHAMPION] } },
    orderBy: { price: "asc" },
    select: { code: true, name: true, price: true, durationDays: true, maxBookmarks: true, maxActiveLobbies: true },
  });
  return plans;
}

// Membuat transaksi Pending dan mengembalikan halaman simulasi pembayaran (FR-30).
export async function checkout(userId: string, plan: keyof typeof PLAN_CODE) {
  const target = await prisma.plan.findUnique({
    where: { code: PLAN_CODE[plan] },
    select: { id: true, code: true, name: true, price: true },
  });
  if (!target) throw notFound("Paket tidak tersedia");

  const { plan: active } = await getActivePlan(userId);
  // Champion sudah mencakup semua fitur Contender, jadi membeli Contender lagi tidak perlu.
  if (active.code === CHAMPION_CODE && target.code === PLAN_CODE.CAPTAIN) {
    throw conflict("Kamu sudah Champion, jadi tidak perlu membeli Contender");
  }

  const orderId = `VA-${randomUUID()}`;
  const paymentUrl = `/pembayaran/simulasi?order=${orderId}`;
  await prisma.transaction.create({
    data: { orderId, userId, planId: target.id, amount: target.price, status: "PENDING", paymentUrl },
  });
  return { orderId, amount: target.price, planName: target.name, paymentUrl };
}

// Pembatalan pembelian Sesi Mentoring yang belum dibayar: paket menjadi DIBATALKAN dan kupon dilepas (FR-31).
// Dipakai juga oleh sapuan kedaluwarsa di services/mentoring.ts.
export async function releaseMentoringPayment(db: Db, transactionId: string, mentoringId: string) {
  await db.mentoring.updateMany({
    where: { id: mentoringId, status: "PENDING_PAYMENT" },
    data: { status: "DIBATALKAN" },
  });
  await db.mentoringCoupon.updateMany({
    where: { usedByTransactionId: transactionId, usedAt: null },
    data: { usedByTransactionId: null },
  });
}

// Pembayaran Sesi Mentoring Berhasil: paket aktif dan kupon ditandai terpakai (FR-32, FR-72).
async function activateMentoringPayment(db: Db, transactionId: string, mentoringId: string, now: Date) {
  const activated = await db.mentoring.updateMany({
    where: { id: mentoringId, status: "PENDING_PAYMENT" },
    data: { status: "ACTIVE", activatedAt: now, messageDeadline: addDays(now, MENTORING_WINDOW_DAYS) },
  });
  await db.mentoringCoupon.updateMany({ where: { usedByTransactionId: transactionId }, data: { usedAt: now } });
  if (activated.count === 0) return; // sudah diaktifkan admin sebelumnya; tidak ada notifikasi ganda

  const mentoring = await db.mentoring.findUnique({
    where: { id: mentoringId },
    select: { createdById: true, mentor: { select: { userId: true } } },
  });
  if (!mentoring) return;
  await notify(db, [mentoring.createdById], "MENTORING_ACTIVE", "Sesi Mentoring aktif", "Pilih slot untuk sesi 1 dan sesi 2 sebelum batas waktunya.");
  await notify(db, [mentoring.mentor.userId], "MENTORING_PURCHASED", "Pembelian Sesi Mentoring baru", "Ada pembeli baru. Cek catatan dan permintaan sesinya di dashboard.");
}

// Memproses notifikasi pembayaran. Idempotensi lewat WebhookEvent.eventKey (NFR-3).
export async function processWebhook(raw: unknown) {
  const body = webhookInput.parse(raw);
  if (!isValidSignature(body.order_id, body.status_code, body.gross_amount, body.signature_key)) {
    throw unauthorized("Signature webhook tidak valid");
  }
  const eventKey = `${body.order_id}:${body.transaction_status}:${body.status_code}`;

  return prisma.$transaction(async (tx) => {
    const seen = await tx.webhookEvent.findUnique({ where: { eventKey }, select: { id: true } });
    if (seen) return { duplicate: true, status: null as string | null };

    const trx = await tx.transaction.findUnique({
      where: { orderId: body.order_id },
      select: {
        id: true, userId: true, planId: true, mentoringId: true, amount: true, status: true,
        plan: { select: { code: true, durationDays: true } },
      },
    });
    if (!trx) throw notFound("Transaksi tidak ditemukan");

    await tx.webhookEvent.create({
      data: {
        eventKey,
        transactionId: trx.id,
        signatureValid: true,
        payload: body as Prisma.InputJsonValue,
        processedAt: new Date(),
      },
    });

    const next = NEXT_STATUS[body.transaction_status];
    if (!next || trx.status !== "PENDING") return { duplicate: false, status: trx.status as string };

    if (next === "PAID" && Math.round(Number(body.gross_amount)) !== trx.amount) {
      throw badRequest("Nominal pembayaran tidak sesuai transaksi");
    }

    // Hanya transisi dari PENDING yang diterima; penanda ini menjaga dari proses ganda.
    const now = new Date();
    const moved = await tx.transaction.updateMany({
      where: { id: trx.id, status: "PENDING" },
      data: { status: next, paidAt: next === "PAID" ? now : undefined },
    });
    if (moved.count === 0) return { duplicate: false, status: trx.status as string };

    if (trx.mentoringId) {
      if (next === "PAID") await activateMentoringPayment(tx, trx.id, trx.mentoringId, now);
      else await releaseMentoringPayment(tx, trx.id, trx.mentoringId);
      return { duplicate: false, status: next as string };
    }

    if (next === "PAID" && trx.planId && trx.plan) {
      await tx.subscription.create({
        data: {
          userId: trx.userId,
          planId: trx.planId,
          startsAt: now,
          endsAt: addDays(now, trx.plan.durationDays),
          transactionId: trx.id,
        },
      });
      if (trx.plan.code === CHAMPION_CODE) {
        await tx.mentoringCoupon.create({
          data: {
            userId: trx.userId,
            amount: CHAMPION_COUPON_AMOUNT,
            sourceTransactionId: trx.id,
            expiresAt: addDays(now, COUPON_DAYS),
          },
        });
      }
    }
    return { duplicate: false, status: next as string };
  });
}

// Simulasi pembayaran internal (FR-31): gateway palsu yang mengirim notifikasi bertanda tangan
// ke endpoint webhook HTTP, sama seperti gateway sungguhan. Jadi seluruh jalur webhook ikut diuji.
export async function simulatePayment(
  userId: string,
  orderId: string,
  outcome: "success" | "failure",
  webhookUrl: string,
) {
  const trx = await prisma.transaction.findFirst({ where: { orderId, userId }, select: { amount: true } });
  if (!trx) throw notFound("Transaksi tidak ditemukan");

  const statusCode = "200";
  const grossAmount = String(trx.amount);
  const notification = {
    order_id: orderId,
    transaction_status: outcome === "success" ? "settlement" : "deny",
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: paymentSignature(orderId, statusCode, grossAmount),
  };

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(notification),
  });
  const json = (await res.json().catch(() => null)) as { data?: unknown; error?: { message?: string } } | null;
  if (!res.ok) {
    throw new AppError(res.status, "PAYMENT_WEBHOOK_FAILED", json?.error?.message ?? "Webhook menolak notifikasi");
  }
  return json?.data;
}

// Jenis pembelian untuk riwayat dan admin: paket membership, atau Sesi Mentoring bila tanpa paket (FR-34, FR-37).
const JENIS_PAKET: Record<string, string> = { FREE: "SERGEANT", PRO: "CAPTAIN", CHAMPION: "CHAMPION" };
export function jenisTransaksi(trx: { plan: { code: string } | null }) {
  return trx.plan ? (JENIS_PAKET[trx.plan.code] ?? trx.plan.code) : "SESI_MENTORING";
}

// Status dibaca dari server, bukan dari parameter URL (FR-33).
export async function transactionStatus(userId: string, orderId: string) {
  const trx = await prisma.transaction.findFirst({
    where: { orderId, userId },
    select: {
      orderId: true, amount: true, discount: true, status: true, paidAt: true, createdAt: true,
      plan: { select: { code: true, name: true } },
    },
  });
  if (!trx) throw notFound("Transaksi tidak ditemukan");

  const plan = trx.plan ? { code: trx.plan.code, name: trx.plan.name } : null;
  const planName = plan?.name ?? "Sesi Mentoring";
  const jenis = jenisTransaksi(trx);
  if (trx.status === "PENDING" && Date.now() - trx.createdAt.getTime() > PENDING_TTL_MS) {
    await prisma.transaction.updateMany({
      where: { orderId, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
    return { orderId: trx.orderId, amount: trx.amount, discount: trx.discount, status: "EXPIRED", paidAt: trx.paidAt, createdAt: trx.createdAt, plan, planName, jenis };
  }
  return { orderId: trx.orderId, amount: trx.amount, discount: trx.discount, status: trx.status, paidAt: trx.paidAt, createdAt: trx.createdAt, plan, planName, jenis };
}

// Riwayat transaksi pengguna (FR-34, bagian membership).
export async function myTransactions(userId: string) {
  const rows = await prisma.transaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      orderId: true, amount: true, discount: true, status: true, paidAt: true, createdAt: true,
      plan: { select: { code: true, name: true } },
    },
  });
  return rows.map((row) => ({ ...row, jenis: jenisTransaksi(row) }));
}

// Paket aktif beserta kupon Champion yang belum dipakai dan belum kedaluwarsa (FR-72).
export async function myMembership(userId: string) {
  const { plan, endsAt } = await getActivePlan(userId);
  const coupons = await prisma.mentoringCoupon.findMany({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { expiresAt: "asc" },
    select: { id: true, amount: true, expiresAt: true },
  });
  return {
    plan: { code: plan.code, name: plan.name, maxBookmarks: plan.maxBookmarks, maxActiveLobbies: plan.maxActiveLobbies },
    endsAt,
    coupons,
  };
}
