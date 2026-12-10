import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { setCaptchaVerifier } from "../src/lib/captcha.js";
import { clearSentMail, sentMail } from "../src/lib/mail.js";
import {
  type Account, createUser, prisma, request, requestForm, resetDb, seedBase, startApi, stopApi,
} from "./helpers.js";

// File terpisah dari tinjauan admin: limit POST /submissions 10 per jam per IP berlaku per proses.
let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Account;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
  clearSentMail();
  setCaptchaVerifier(async (token) => token === "lolos");
});

const track = (overrides: Record<string, unknown>) => ({
  requirements: "Mahasiswa aktif",
  fee: 0,
  mode: "ONLINE",
  deadline: "2027-01-31",
  registerUrl: "https://example.com/daftar",
  ...overrides,
});

describe("setujui pengajuan campuran individu dan tim", () => {
  test("batas minimal tim dihitung dari cabang tim saja, cabang individu tidak menurunkannya ke 1", async () => {
    const email = "campuran@kantor.co.id";
    const data = {
      firstName: "Budi",
      lastName: "Santoso",
      company: "PT Contoh",
      workEmail: email,
      phone: "081234567890",
      title: "Lomba Campuran",
      organizer: "Himpunan Informatika",
      tingkat: "NASIONAL",
      description: "Lomba desain antarmuka untuk mahasiswa.",
      registrationOpenAt: "2026-12-20",
      announcementAt: "2027-02-15",
      tracks: [
        track({ name: "Solo", minMembers: 1, maxMembers: 1 }),
        track({ name: "Tim", minMembers: 2, maxMembers: 4 }),
      ],
    };
    const created = await requestForm("POST", "/submissions", {
      fields: { data: JSON.stringify(data), captchaToken: "lolos" },
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const token = /konfirmasi\/([A-Za-z0-9_-]+)/.exec(sentMail().at(-1)!.text)![1];
    await request("GET", `/submissions/confirm/${token}`);

    const res = await request("POST", `/admin/submissions/${created.body.data.id}/approve`, {
      cookie: admin.cookie,
      body: { categoryId: base.category.id },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const kegiatan = await prisma.kegiatan.findUniqueOrThrow({ where: { id: res.body.data.kegiatanId } });
    assert.equal(kegiatan.tipePeserta, "TIM");
    assert.equal(kegiatan.teamSizeMin, 2);
    assert.equal(kegiatan.teamSizeMax, 4);
  });
});
