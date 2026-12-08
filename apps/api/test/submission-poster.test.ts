import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { hashToken, newToken } from "../src/services/submission.js";
import {
  type Account, createLomba, createUser, prisma, requestForm, resetDb, seedBase, startApi, stopApi,
} from "./helpers.js";

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Account;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
});

// Pengajuan yang sudah disetujui beserta posternya, langsung di database.
async function approvedWithPoster(published: boolean) {
  const submission = await prisma.competitionSubmission.create({
    data: {
      status: "DISETUJUI",
      firstName: "Budi",
      lastName: "Santoso",
      company: "PT Contoh",
      workEmail: `poster${Math.random().toString(36).slice(2, 8)}@kantor.co.id`,
      phone: "081234567890",
      title: "Lomba Poster",
      organizer: "Panitia",
      tingkat: "NASIONAL",
      description: "Lomba untuk menguji poster.",
      registrationOpenAt: new Date("2026-12-20"),
      announcementAt: new Date("2027-02-15"),
      emailTokenHash: hashToken(newToken()),
      emailTokenExpiresAt: new Date(Date.now() + 60_000),
      files: { create: [{ mime: "image/png", size: PNG.length, data: PNG }] },
    },
  });
  return createLomba(admin.user.id, base.category.id, { submissionId: submission.id, published });
}

describe("poster lomba hasil pengajuan (FR-78)", () => {
  test("poster lomba yang tayang bisa dibaca publik", async () => {
    const kegiatan = await approvedWithPoster(true);

    const res = await requestForm("GET", `/kegiatan/${kegiatan.id}/poster`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "image/png");
  });

  test("lomba yang belum tayang tidak menampilkan poster", async () => {
    const kegiatan = await approvedWithPoster(false);

    const res = await requestForm("GET", `/kegiatan/${kegiatan.id}/poster`);
    assert.equal(res.status, 404);
  });

  test("lomba buatan admin tanpa pengajuan tidak punya poster di sini", async () => {
    const kegiatan = await createLomba(admin.user.id, base.category.id, {});

    const res = await requestForm("GET", `/kegiatan/${kegiatan.id}/poster`);
    assert.equal(res.status, 404);
  });
});
