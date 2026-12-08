import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { setCaptchaVerifier } from "../src/lib/captcha.js";
import { clearSentMail, sentMail } from "../src/lib/mail.js";
import { hashToken, newToken } from "../src/services/submission.js";
import { prisma, request, requestForm, resetDb, startApi, stopApi } from "./helpers.js";

const payload = (workEmail: string, title = "Lomba Desain Antarmuka") => ({
  firstName: "Budi",
  lastName: "Santoso",
  company: "PT Contoh",
  workEmail,
  phone: "081234567890",
  title,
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
});

const submit = (data: unknown) =>
  requestForm("POST", "/submissions", { fields: { data: JSON.stringify(data), captchaToken: "lolos" } });

// Kirim pengajuan dan ambil token konfirmasi dari email yang tercatat.
async function pendingWithToken(email: string, title?: string) {
  const res = await submit(payload(email, title));
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const mail = sentMail().at(-1)!;
  const token = /konfirmasi\/([A-Za-z0-9_-]+)/.exec(mail.text)![1];
  return { id: res.body.data.id as string, token };
}

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  clearSentMail();
  setCaptchaVerifier(async (token) => token === "lolos");
});

describe("konfirmasi email pengajuan (FR-78)", () => {
  test("tautan konfirmasi memindahkan pengajuan ke antrean admin", async () => {
    const { id, token } = await pendingWithToken("konfirmasi@kantor.co.id");

    const res = await request("GET", `/submissions/confirm/${token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.status, "MENUNGGU");
    assert.equal((await prisma.competitionSubmission.findUniqueOrThrow({ where: { id } })).status, "MENUNGGU");
  });

  test("tautan yang sudah dipakai dijawab 200 tanpa mengubah apa pun", async () => {
    const { token } = await pendingWithToken("ulang@kantor.co.id");
    await request("GET", `/submissions/confirm/${token}`);

    const again = await request("GET", `/submissions/confirm/${token}`);
    assert.equal(again.status, 200);
    assert.equal(again.body.data.status, "MENUNGGU");
  });

  test("token yang tidak dikenal ditolak 404", async () => {
    const res = await request("GET", "/submissions/confirm/tidak-ada");
    assert.equal(res.status, 404);
  });

  test("tautan yang sudah kedaluwarsa ditolak 410 dan pengajuan tetap menunggu konfirmasi", async () => {
    const { id, token } = await pendingWithToken("lewat@kantor.co.id");
    await prisma.competitionSubmission.update({
      where: { id },
      data: { emailTokenExpiresAt: new Date(Date.now() - 1000) },
    });

    const res = await request("GET", `/submissions/confirm/${token}`);
    assert.equal(res.status, 410);
    assert.equal((await prisma.competitionSubmission.findUniqueOrThrow({ where: { id } })).status, "MENUNGGU_KONFIRMASI_EMAIL");
  });
});

describe("ajukan ulang setelah penolakan (FR-78)", () => {
  // Penolakan admin (Task 6) memberi tautan ajukan ulang; di sini disiapkan langsung di database.
  async function rejectedWithResubmit(email: string) {
    const { id } = await pendingWithToken(email, "Lomba Lama");
    const token = newToken();
    await prisma.competitionSubmission.update({
      where: { id },
      data: {
        status: "DITOLAK",
        rejectReason: "Link pendaftaran salah",
        resubmitTokenHash: hashToken(token),
        resubmitTokenExpiresAt: new Date(Date.now() + 60_000),
      },
    });
    return { id, token };
  }

  test("form ajukan ulang berisi data lama tanpa isi poster", async () => {
    const { token } = await rejectedWithResubmit("draf@kantor.co.id");

    const res = await request("GET", `/submissions/resubmit/${token}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.title, "Lomba Lama");
    assert.equal(res.body.data.workEmail, "draf@kantor.co.id");
    assert.equal(res.body.data.tracks.length, 1);
    assert.equal(res.body.data.hasPoster, false);
  });

  test("ajukan ulang membuat pengajuan baru, pengajuan lama tetap ada, dan tautannya hangus", async () => {
    const { id, token } = await rejectedWithResubmit("ulang-lagi@kantor.co.id");
    const body = { ...payload("ulang-lagi@kantor.co.id", "Lomba Diperbaiki"), };

    const first = await requestForm("POST", `/submissions/resubmit/${token}`, {
      fields: { data: JSON.stringify(body), captchaToken: "lolos" },
    });
    assert.equal(first.status, 201, JSON.stringify(first.body));
    assert.equal(first.body.data.status, "MENUNGGU_KONFIRMASI_EMAIL");
    assert.notEqual(first.body.data.id, id);

    const original = await prisma.competitionSubmission.findUniqueOrThrow({ where: { id } });
    assert.equal(original.status, "DITOLAK");
    assert.equal(original.resubmitTokenHash, null);

    const second = await requestForm("POST", `/submissions/resubmit/${token}`, {
      fields: { data: JSON.stringify(body), captchaToken: "lolos" },
    });
    assert.equal(second.status, 404);
  });

  test("tautan ajukan ulang yang kedaluwarsa ditolak 410", async () => {
    const { id, token } = await rejectedWithResubmit("basi@kantor.co.id");
    await prisma.competitionSubmission.update({
      where: { id },
      data: { resubmitTokenExpiresAt: new Date(Date.now() - 1000) },
    });

    const res = await request("GET", `/submissions/resubmit/${token}`);
    assert.equal(res.status, 410);
  });
});
