import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { setCaptchaVerifier } from "../src/lib/captcha.js";
import { clearSentMail, sentMail } from "../src/lib/mail.js";
import { hashToken } from "../src/services/submission.js";
import { prisma, requestForm, resetDb, startApi, stopApi } from "./helpers.js";

// Ada 8 permintaan di satu file, di bawah batas 10 per IP per jam.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const file = (bytes: Buffer, name: string) => Object.assign(new Blob([bytes]), { name });

const payload = (overrides: Record<string, unknown> = {}) => ({
  firstName: "Budi",
  lastName: "Santoso",
  company: "PT Contoh",
  workEmail: "Budi@Kantor.co.id",
  phone: "081234567890",
  title: "Lomba Desain Antarmuka",
  organizer: "Himpunan Informatika",
  tingkat: "NASIONAL",
  description: "Lomba desain antarmuka untuk mahasiswa.",
  registrationOpenAt: "2026-12-20",
  announcementAt: "2027-02-15",
  tracks: [
    {
      name: "UI/UX Design",
      requirements: "Mahasiswa aktif",
      minMembers: 2,
      maxMembers: 4,
      fee: 0,
      mode: "ONLINE",
      deadline: "2027-01-31",
      registerUrl: "https://example.com/daftar",
    },
  ],
  ...overrides,
});

const submit = (data: unknown, opts: { captcha?: string; poster?: Blob; email?: string } = {}) =>
  requestForm("POST", "/submissions", {
    fields: {
      data: typeof data === "string" ? data : JSON.stringify(data),
      captchaToken: opts.captcha ?? "lolos",
    },
    files: opts.poster ? { poster: opts.poster } : {},
  });

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  clearSentMail();
  setCaptchaVerifier(async (token) => token === "lolos");
});

describe("pengajuan lomba dari publik (FR-78)", () => {
  test("captcha tidak sah ditolak", async () => {
    const res = await submit(payload(), { captcha: "salah" });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.captchaToken);
    assert.equal(await prisma.competitionSubmission.count(), 0);
  });

  test("data yang bukan JSON ditolak dengan kolom data", async () => {
    const res = await submit("{rusak");
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.data);
  });

  test("poster berekstensi PNG tetapi isinya bukan gambar ditolak", async () => {
    const res = await submit(payload(), { poster: file(Buffer.from("bukan gambar"), "poster.png") });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.poster);
    assert.equal(await prisma.competitionSubmission.count(), 0);
  });

  test("pengajuan sah tanpa akun: 201, data tersimpan, email konfirmasi dikirim ke huruf kecil", async () => {
    const res = await submit(payload(), { poster: file(PNG, "poster.png") });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.status, "MENUNGGU_KONFIRMASI_EMAIL");

    const row = await prisma.competitionSubmission.findUniqueOrThrow({
      where: { id: res.body.data.id },
      include: { tracks: true, files: true },
    });
    assert.equal(row.workEmail, "budi@kantor.co.id");
    assert.equal(row.tracks.length, 1);
    assert.equal(row.files.length, 1);
    assert.equal(row.files[0].mime, "image/png");

    const [mail] = sentMail();
    assert.equal(mail.to, "budi@kantor.co.id");
    const token = /konfirmasi\/([A-Za-z0-9_-]+)/.exec(mail.text)?.[1];
    assert.ok(token, "tautan konfirmasi ada di email");
    assert.equal(hashToken(token), row.emailTokenHash, "database hanya menyimpan hash token");
  });

  test("email yang sama dibatasi 3 pengajuan dalam 24 jam", async () => {
    const email = { workEmail: "sari@perusahaan.co.id" };
    for (let i = 0; i < 3; i += 1) {
      const res = await submit(payload(email));
      assert.equal(res.status, 201, JSON.stringify(res.body));
    }
    const fourth = await submit(payload(email));
    assert.equal(fourth.status, 429);
    assert.equal(await prisma.competitionSubmission.count({ where: { workEmail: email.workEmail } }), 3);
  });
});
