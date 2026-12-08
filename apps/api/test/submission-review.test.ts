import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { setCaptchaVerifier } from "../src/lib/captcha.js";
import { clearSentMail, sentMail } from "../src/lib/mail.js";
import {
  type Account, createLomba, createUser, prisma, request, requestForm, resetDb, seedBase, startApi, stopApi,
} from "./helpers.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Account;
let counter = 0;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
  clearSentMail();
  setCaptchaVerifier(async (token) => token === "lolos");
});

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

// Pengajuan yang sudah dikonfirmasi email, siap ditinjau admin. Email unik per pemanggilan.
async function reviewable(title?: string) {
  counter += 1;
  const email = `pengaju${counter}@kantor.co.id`;
  const res = await requestForm("POST", "/submissions", {
    fields: { data: JSON.stringify(payload(email, title)), captchaToken: "lolos" },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const token = /konfirmasi\/([A-Za-z0-9_-]+)/.exec(sentMail().at(-1)!.text)![1];
  await request("GET", `/submissions/confirm/${token}`);
  return res.body.data.id as string;
}

describe("tinjauan admin pengajuan lomba (FR-36, FR-78)", () => {
  test("hanya admin yang bisa melihat daftar pengajuan", async () => {
    const participant = await createUser();
    assert.equal((await request("GET", "/admin/submissions", { cookie: participant.cookie })).status, 403);
    assert.equal((await request("GET", "/admin/submissions")).status, 401);
  });

  test("pengajuan yang belum dikonfirmasi email tidak muncul di daftar dan tidak bisa dibuka", async () => {
    const res = await requestForm("POST", "/submissions", {
      fields: { data: JSON.stringify(payload("belum@kantor.co.id")), captchaToken: "lolos" },
    });
    const id = res.body.data.id;

    const list = await request("GET", "/admin/submissions", { cookie: admin.cookie });
    assert.equal(list.body.data.length, 0);
    assert.equal((await request("GET", `/admin/submissions/${id}`, { cookie: admin.cookie })).status, 404);
    const approve = await request("POST", `/admin/submissions/${id}/approve`, {
      cookie: admin.cookie,
      body: { categoryId: base.category.id },
    });
    assert.equal(approve.status, 409);
  });

  test("daftar memuat pengajuan terkonfirmasi, bisa difilter status dan dicari", async () => {
    const id = await reviewable("Lomba Cari Saya");
    await reviewable("Lomba Lain");

    const all = await request("GET", "/admin/submissions", { cookie: admin.cookie });
    assert.equal(all.body.data.length, 2);

    const found = await request("GET", "/admin/submissions?q=cari", { cookie: admin.cookie });
    assert.deepEqual(found.body.data.map((row: { id: string }) => row.id), [id]);

    const approved = await request("GET", "/admin/submissions?status=DISETUJUI", { cookie: admin.cookie });
    assert.equal(approved.body.data.length, 0);
  });

  test("detail menandai lomba yang mirip, tanpa menghalangi persetujuan", async () => {
    await createLomba(admin.user.id, base.category.id, { title: "Lomba Desain Antarmuka Nasional" });
    const id = await reviewable("Lomba Desain Antarmuka");

    const res = await request("GET", `/admin/submissions/${id}`, { cookie: admin.cookie });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.similar.length, 1);
    assert.equal(res.body.data.ipAddress, undefined, "IP tidak ikut ke admin");
    assert.equal(res.body.data.tracks.length, 1);
  });

  test("setujui membuat lomba tayang dengan cabang dan tautan ke pengajuan", async () => {
    const id = await reviewable("Lomba Tayang");

    const res = await request("POST", `/admin/submissions/${id}/approve`, {
      cookie: admin.cookie,
      body: { categoryId: base.category.id },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const kegiatan = await prisma.kegiatan.findUniqueOrThrow({
      where: { id: res.body.data.kegiatanId },
      include: { tracks: true },
    });
    assert.equal(kegiatan.published, true);
    assert.equal(kegiatan.submissionId, id);
    assert.equal(kegiatan.createdById, admin.user.id);
    assert.equal(kegiatan.tipePeserta, "TIM", "ada cabang dengan lebih dari satu anggota");
    assert.equal(kegiatan.tracks.length, 1);
    assert.equal(kegiatan.tracks[0].name, "UI/UX Design");
    assert.equal(kegiatan.tracks[0].maxMembers, 4);
    assert.equal(kegiatan.posterUrl, null);

    const submission = await prisma.competitionSubmission.findUniqueOrThrow({ where: { id } });
    assert.equal(submission.status, "DISETUJUI");
    assert.equal(submission.reviewedById, admin.user.id);
    assert.ok(sentMail().some((m) => m.subject.includes("tayang")));
  });

  test("setujui dua kali ditolak 409", async () => {
    const id = await reviewable();
    const body = { categoryId: base.category.id };
    assert.equal((await request("POST", `/admin/submissions/${id}/approve`, { cookie: admin.cookie, body })).status, 200);
    assert.equal((await request("POST", `/admin/submissions/${id}/approve`, { cookie: admin.cookie, body })).status, 409);
    assert.equal(await prisma.kegiatan.count({ where: { submissionId: id } }), 1);
  });

  test("dua persetujuan bersamaan hanya membuat satu lomba", async () => {
    const id = await reviewable();
    const body = { categoryId: base.category.id };
    const [a, b] = await Promise.all([
      request("POST", `/admin/submissions/${id}/approve`, { cookie: admin.cookie, body }),
      request("POST", `/admin/submissions/${id}/approve`, { cookie: admin.cookie, body }),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    assert.equal(await prisma.kegiatan.count({ where: { submissionId: id } }), 1);
  });

  test("setujui tanpa kategori ditolak", async () => {
    const id = await reviewable();
    const res = await request("POST", `/admin/submissions/${id}/approve`, { cookie: admin.cookie, body: {} });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.categoryId);
  });

  test("tolak tanpa alasan ditolak; tolak dengan alasan mengirim tautan ajukan ulang", async () => {
    const id = await reviewable();
    const empty = await request("POST", `/admin/submissions/${id}/reject`, { cookie: admin.cookie, body: {} });
    assert.equal(empty.status, 400);
    assert.ok(empty.body.error.fields.reason);

    const res = await request("POST", `/admin/submissions/${id}/reject`, {
      cookie: admin.cookie,
      body: { reason: "Link pendaftaran tidak bisa dibuka" },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const row = await prisma.competitionSubmission.findUniqueOrThrow({ where: { id } });
    assert.equal(row.status, "DITOLAK");
    assert.equal(row.rejectReason, "Link pendaftaran tidak bisa dibuka");
    assert.ok(row.resubmitTokenHash);

    const mail = sentMail().at(-1)!;
    assert.match(mail.text, /Link pendaftaran tidak bisa dibuka/);
    assert.match(mail.text, /\/submit\/ajukan-ulang\//);
  });

  test("pengajuan yang sudah ditolak tidak bisa disetujui", async () => {
    const id = await reviewable();
    await request("POST", `/admin/submissions/${id}/reject`, {
      cookie: admin.cookie,
      body: { reason: "Data tidak lengkap" },
    });
    const res = await request("POST", `/admin/submissions/${id}/approve`, {
      cookie: admin.cookie,
      body: { categoryId: base.category.id },
    });
    assert.equal(res.status, 409);
  });
});
