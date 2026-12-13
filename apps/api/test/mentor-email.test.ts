// Kabar hasil pengajuan mentor lewat email + notifikasi lonceng (FR-92).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import type { TokenPayload } from "google-auth-library";
import { clearSentMail, sentMail } from "../src/lib/mail.js";
import { resolveUser } from "../src/routes/auth.js";
import { createUser, prisma, request, requestForm, resetDb, seedBase, startApi, stopApi } from "./helpers.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
  clearSentMail();
});

const PDF = () => Object.assign(new Blob([Buffer.from("%PDF-1.4\nisi uji")], { type: "application/pdf" }), { name: "cv.pdf" });

// Isian lama (jadwal, link meet) ikut dikirim supaya tes cocok sebelum dan sesudah form tanpa jadwal.
const form = (overrides: Record<string, string | string[]> = {}) => ({
  status: "working",
  company: "Tokopedia",
  jobRole: "Software Engineer",
  fullName: "Sari Wulandari",
  email: "sari.mentor@gmail.com",
  whatsapp: "081234567890",
  fields: ["Programming"],
  motivation: "Saya ingin membimbing mahasiswa yang baru pertama ikut lomba tingkat nasional.",
  achievements: "Juara 1 Hackathon Nasional 2024",
  proofLink: "https://linkedin.com/in/sari",
  days: ["Sab"],
  timeSlot: "sore",
  meetUrl: "https://meet.google.com/abc-defg-hij",
  consent: "true",
  ...overrides,
});

async function apply(overrides: Record<string, string | string[]> = {}, cookie?: string) {
  const res = await requestForm("POST", "/mentor-applications", { cookie, fields: form(overrides), files: { cv: PDF() } });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data.id as string;
}

const mailsTo = (to: string) => sentMail().filter((m) => m.to === to);

describe("email hasil pengajuan mentor (FR-92)", () => {
  test("pengajuan masuk mengirim email 'sedang ditinjau' ke email pribadi", async () => {
    await apply();
    const [mail] = mailsTo("sari.mentor@gmail.com");
    assert.ok(mail);
    assert.match(mail.subject, /sudah kami terima/);
    assert.match(mail.text, /Menunggu/);
  });

  test("disetujui: mentor eksternal dapat tier, harga, email login, dan tautan dashboard", async () => {
    const id = await apply();
    clearSentMail();
    const res = await request("POST", `/admin/mentor-applications/${id}/approve`, {
      cookie: admin.cookie, body: { tier: "ACE", reason: "Juara 1 nasional" },
    });
    assert.equal(res.status, 200);

    const [mail] = mailsTo("sari.mentor@gmail.com");
    assert.match(mail.subject, /resmi jadi mentor/);
    assert.match(mail.text, /Tier kamu: Ace, harga Sesi Mentoring Rp80\.000/);
    assert.match(mail.text, /Catatan admin: Juara 1 nasional/);
    assert.match(mail.text, /pakai email ini \(sari\.mentor@gmail\.com\)/);
    assert.match(mail.text, /http:\/\/localhost:3000\/mentor/);
  });

  test("disetujui: mahasiswa UPNVJ yang login juga dapat notifikasi lonceng", async () => {
    const account = await createUser({ campusId: base.campus.id });
    const id = await apply({ status: "upnvj", nim: "2110511001", campusEmail: "sari@mahasiswa.upnvj.ac.id" }, account.cookie);
    await request("POST", `/admin/mentor-applications/${id}/approve`, { cookie: admin.cookie, body: { tier: "BUDDY" } });

    const approved = mailsTo("sari.mentor@gmail.com").at(-1)!;
    assert.match(approved.text, /akun Google kampus/);
    const types = (await prisma.notification.findMany({ where: { userId: account.user.id } })).map((n) => n.type);
    assert.deepEqual(types.sort(), ["MENTOR_APPLICATION_APPROVED", "MENTOR_APPLICATION_RECEIVED"]);
  });

  test("ditolak: email memuat alasan admin dan tautan ajukan ulang", async () => {
    const id = await apply();
    clearSentMail();
    const res = await request("POST", `/admin/mentor-applications/${id}/reject`, {
      cookie: admin.cookie, body: { reason: "Bukti prestasi belum bisa dibuka" },
    });
    assert.equal(res.status, 200);

    const [mail] = mailsTo("sari.mentor@gmail.com");
    assert.match(mail.subject, /Hasil pengajuan mentor/);
    assert.match(mail.text, /Alasan dari admin: Bukti prestasi belum bisa dibuka/);
    assert.match(mail.text, /\/apply-mentor/);
  });

  test("keputusan yang ditolak sistem (sudah diproses) tidak mengirim email lagi", async () => {
    const id = await apply();
    await request("POST", `/admin/mentor-applications/${id}/reject`, { cookie: admin.cookie, body: { reason: "Belum cocok" } });
    clearSentMail();
    const again = await request("POST", `/admin/mentor-applications/${id}/approve`, { cookie: admin.cookie, body: { tier: "ACE" } });
    assert.equal(again.status, 409);
    assert.equal(sentMail().length, 0);
  });
});

// Peran mentor mahasiswa UPNVJ menempel ke akun kampus, bukan ke email pribadi (keputusan 19 Nov).
describe("akun mentor mahasiswa UPNVJ", () => {
  const upnvj = { status: "upnvj", nim: "2110511001", campusEmail: "Sari@mahasiswa.upnvj.ac.id" };
  const login = (email: string, sub: string) => resolveUser({ email, sub, name: "Sari" } as TokenPayload);
  const isMentor = async (userId: string) =>
    (await prisma.userRole.findMany({ where: { userId } })).some((r) => r.role === "MENTOR");

  test("mengajukan dari akun kampus: akun kampus jadi mentor, email pribadi tidak bisa login", async () => {
    const account = await createUser({ campusId: base.campus.id });
    const id = await apply(upnvj, account.cookie);
    await request("POST", `/admin/mentor-applications/${id}/approve`, { cookie: admin.cookie, body: { tier: "BUDDY" } });

    assert.ok(await isMentor(account.user.id));
    await assert.rejects(login("sari.mentor@gmail.com", "sub-gmail-sari"), /domain_not_allowed/);
    assert.equal(await prisma.user.count({ where: { email: "sari.mentor@gmail.com" } }), 0);
  });

  test("mengajukan tanpa sesi lalu baru login kampus: peran mentor ikut ke akun kampus", async () => {
    await prisma.campus.update({ where: { id: base.campus.id }, data: { emailDomain: "mahasiswa.upnvj.ac.id" } });
    const id = await apply(upnvj);
    await request("POST", `/admin/mentor-applications/${id}/approve`, { cookie: admin.cookie, body: { tier: "ACE", weeklyQuota: 2 } });

    await assert.rejects(login("sari.mentor@gmail.com", "sub-gmail-sari"), /domain_not_allowed/);
    const campus = await login("sari@mahasiswa.upnvj.ac.id", "sub-kampus-sari");
    assert.ok(await isMentor(campus.id));
    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: campus.id } });
    assert.equal(mentor.tier, "ACE");
    assert.equal((await prisma.mentorApplication.findUniqueOrThrow({ where: { id } })).userId, campus.id);
  });

  test("akun kampus sudah ada tapi mengajukan tanpa sesi: dicocokkan lewat email kampus", async () => {
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "sari@mahasiswa.upnvj.ac.id" } });
    const id = await apply(upnvj);
    await request("POST", `/admin/mentor-applications/${id}/approve`, { cookie: admin.cookie, body: { tier: "BUDDY" } });
    assert.ok(await isMentor(account.user.id));
  });
});
