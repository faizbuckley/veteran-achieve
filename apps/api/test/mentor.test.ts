// Pendaftaran mentor (FR-23, FR-50), unggahan berkas, dan persetujuan admin (FR-36, FR-70).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import type { TokenPayload } from "google-auth-library";
import { resolveUser } from "../src/routes/auth.js";
import {
  createUser, prisma, request, requestBytes, requestForm, resetDb, seedBase, startApi, stopApi,
} from "./helpers.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
});

// Berkas dengan isi sesuai jenisnya (tanda awal berkas: PDF, PNG, JPEG).
const PDF = () => new Blob([Buffer.from("%PDF-1.4\nisi uji")], { type: "application/pdf" });
const PNG = () => new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: "image/png" });
const named = (blob: Blob, name: string) => Object.assign(blob, { name });

const MOTIVASI = "Saya ingin membimbing mahasiswa yang baru pertama ikut lomba tingkat nasional.";

// Isian formulir yang valid sesuai FE (apply-mentor/validation.ts).
const fields = (overrides: Record<string, string | string[]> = {}) => ({
  status: "upnvj",
  nim: "2110511001",
  campusEmail: "budi@mahasiswa.upnvj.ac.id",
  fullName: "Budi Santoso",
  email: "budi.mentor@gmail.com",
  whatsapp: "081234567890",
  fields: ["Programming", "Business Plan"],
  motivation: MOTIVASI,
  achievements: "Juara 2 Hackathon Nasional 2025",
  proofLink: "https://linkedin.com/in/budi",
  days: ["Sab", "Min"],
  timeSlot: "sore",
  meetUrl: "https://meet.google.com/abc-defg-hij",
  consent: "true",
  ...overrides,
});

const apply = (fieldOverrides: Record<string, string | string[]> = {}, files: Record<string, Blob> = { cv: named(PDF(), "cv.pdf") }, cookie?: string) =>
  requestForm("POST", "/mentor-applications", { cookie, fields: fields(fieldOverrides), files });

const applyOk = async (cookie?: string) => {
  const res = await apply({}, { cv: named(PDF(), "cv.pdf"), photo: named(PNG(), "foto.png") }, cookie);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data as { id: string; status: string };
};

describe("pengajuan dari luar (FR-23)", () => {
  test("tanpa login diterima sebagai PENDING, berkas tersimpan dengan nama acak", async () => {
    const res = await apply({}, {
      cv: named(PDF(), "../../cv-asli.pdf"),
      photo: named(PNG(), "foto.png"),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "PENDING");
    assert.equal(JSON.stringify(res.body).includes("cv-asli"), false);
    const row = await prisma.mentorApplication.findUniqueOrThrow({
      where: { id: res.body.data.id }, include: { files: true },
    });
    assert.equal(row.userId, null);
    assert.deepEqual(row.fields, ["Programming", "Business Plan"]);
    assert.equal(row.tier, null);
    const kinds = row.files.map((f) => f.kind).sort();
    assert.deepEqual(kinds, ["CV", "PHOTO"]);
    const cv = row.files.find((f) => f.kind === "CV")!;
    assert.equal(cv.mime, "application/pdf");
    assert.equal(Buffer.from(cv.data).subarray(0, 4).toString("latin1"), "%PDF", "isi berkas disimpan utuh");
    assert.equal(cv.size, Buffer.from(cv.data).length);
  });

  test("mahasiswa yang sudah login dihubungkan ke akunnya", async () => {
    const { user, cookie } = await createUser({ campusId: base.campus.id });
    const created = await applyOk(cookie);

    const row = await prisma.mentorApplication.findUniqueOrThrow({ where: { id: created.id } });
    assert.equal(row.userId, user.id);
  });

  test("NIM dan email kampus harus cocok untuk mahasiswa UPNVJ", async () => {
    const res = await apply({ nim: "abc", campusEmail: "budi@gmail.com" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.nim);
    assert.ok(res.body.error.fields.campusEmail);
  });

  test("mahasiswa kampus lain mengisi nama kampus dan semester", async () => {
    const res = await apply({ status: "other", campusName: "UI", semester: "99" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.semester);
    assert.ok(res.body.error.fields.campusName);
  });

  test("praktisi mengisi perusahaan dan peran", async () => {
    const res = await apply({ status: "working", company: "", jobRole: "" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.company);
    assert.ok(res.body.error.fields.jobRole);
  });

  test("bidang, motivasi, dan jadwal diisi dengan batas yang sama dengan form", async () => {
    const res = await apply({
      fields: [], motivation: "terlalu pendek", achievements: "x", days: [], timeSlot: "tengah malam",
    });

    assert.equal(res.status, 400);
    for (const key of ["fields", "motivation", "achievements", "days", "timeSlot"]) {
      assert.ok(res.body.error.fields[key], key);
    }
  });

  test("jadwal boleh ditulis bebas sebagai pengganti hari dan rentang waktu", async () => {
    const { days: _days, timeSlot: _slot, ...rest } = fields({ availability: "Sen–Rab 19.00–21.00 WIB" });
    const res = await requestForm("POST", "/mentor-applications", {
      fields: rest, files: { cv: named(PDF(), "cv.pdf") },
    });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const row = await prisma.mentorApplication.findUniqueOrThrow({ where: { id: res.body.data.id } });
    assert.equal(row.availability, "Sen–Rab 19.00–21.00 WIB");
  });

  test("jadwal bebas yang terlalu pendek ditolak", async () => {
    const { days: _days, timeSlot: _slot, ...rest } = fields({ availability: "Sen" });
    const res = await requestForm("POST", "/mentor-applications", {
      fields: rest, files: { cv: named(PDF(), "cv.pdf") },
    });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.availability);
  });

  test("tautan meeting harus Google Meet atau Zoom", async () => {
    const res = await apply({ meetUrl: "https://example.com/rapat" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.meetUrl);
  });

  test("persetujuan harus dicentang", async () => {
    const res = await apply({ consent: "false" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.consent);
  });

  test("CV atau tautan portofolio wajib, bukti prestasi atau tautan wajib", async () => {
    const noCv = await apply({ proofLink: "" }, {});
    assert.equal(noCv.status, 400);
    assert.ok(noCv.body.error.fields.cv);
    assert.ok(noCv.body.error.fields.proof);
  });

  test("berkas dengan isi yang tidak sesuai jenisnya ditolak", async () => {
    const fakePdf = new Blob([Buffer.from("bukan pdf")], { type: "application/pdf" });
    const res = await apply({}, { cv: named(fakePdf, "cv.pdf") });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.cv);
  });

  test("foto lebih dari 2 MB ditolak", async () => {
    const big = new Blob([Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(3 * 1024 * 1024)])], { type: "image/png" });
    const res = await apply({}, { cv: named(PDF(), "cv.pdf"), photo: named(big, "foto.png") });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.photo);
  });

  test("berkas lebih dari 5 MB ditolak oleh unggahan", async () => {
    const huge = new Blob([Buffer.concat([Buffer.from("%PDF"), Buffer.alloc(6 * 1024 * 1024)])], { type: "application/pdf" });
    const res = await apply({}, { cv: named(huge, "cv.pdf") });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.cv);
  });

  test("satu pengajuan menunggu per email", async () => {
    await applyOk();
    const again = await apply({}, { cv: named(PDF(), "cv.pdf") });

    assert.equal(again.status, 409);
  });
});

describe("daftar dan berkas untuk admin (FR-36)", () => {
  test("peserta biasa tidak bisa melihat daftar pengajuan", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("GET", "/admin/mentor-applications", { cookie });
    assert.equal(res.status, 403);
  });

  test("admin melihat daftar dan memfilter status", async () => {
    await applyOk();
    const all = await request("GET", "/admin/mentor-applications", { cookie: admin.cookie });
    assert.equal(all.status, 200);
    assert.equal(all.body.data.length, 1);
    assert.deepEqual(all.body.data[0].files, { photo: true, cv: true, proof: false });

    const approved = await request("GET", "/admin/mentor-applications?status=APPROVED", { cookie: admin.cookie });
    assert.equal(approved.body.data.length, 0);
  });

  test("admin mengunduh berkas, peserta tidak bisa, jenis tak dikenal ditolak", async () => {
    const created = await applyOk();
    const ok = await requestForm("GET", `/admin/mentor-applications/${created.id}/files/cv`, { cookie: admin.cookie });
    assert.equal(ok.status, 200);
    assert.match(String(ok.headers.get("content-type")), /pdf/);

    const { cookie } = await createUser({ campusId: base.campus.id });
    const denied = await requestForm("GET", `/admin/mentor-applications/${created.id}/files/cv`, { cookie });
    assert.equal(denied.status, 403);

    const unknown = await requestForm("GET", `/admin/mentor-applications/${created.id}/files/rahasia`, { cookie: admin.cookie });
    assert.equal(unknown.status, 404);
  });
});

describe("persetujuan dan penolakan (FR-36, FR-70)", () => {
  test("menyetujui menetapkan tier dan kuota, lalu akun yang sudah ada jadi mentor", async () => {
    const created = await applyOk();
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "budi.mentor@gmail.com" } });

    const res = await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "ACE", weeklyQuota: 3 },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "APPROVED");
    const roles = await prisma.userRole.findMany({ where: { userId: account.user.id } });
    assert.ok(roles.some((r) => r.role === "MENTOR"));
    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });
    assert.equal(mentor.tier, "ACE");
    assert.equal(mentor.weeklyQuota, 3);
    assert.deepEqual(mentor.expertise, ["Programming", "Business Plan"]);
  });

  test("pengajuan dari luar kampus menjadi mentor saat pertama kali login", async () => {
    const created = await applyOk();
    await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "VETERAN", weeklyQuota: 2 },
    });

    const payload = { email: "budi.mentor@gmail.com", sub: "sub-luar-kampus", name: "Budi" } as TokenPayload;
    const user = await resolveUser(payload);

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(mentor.tier, "VETERAN");
    assert.equal(mentor.weeklyQuota, 2);
  });

  test("tier dan kuota di luar aturan ditolak", async () => {
    const created = await applyOk();
    const badTier = await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "PLATINUM", weeklyQuota: 3 },
    });
    assert.equal(badTier.status, 400);

    const badQuota = await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 51 },
    });
    assert.equal(badQuota.status, 400);
    assert.equal((await prisma.mentorApplication.findUniqueOrThrow({ where: { id: created.id } })).status, "PENDING");
  });

  test("pengajuan yang sudah diproses tidak bisa diproses lagi", async () => {
    const created = await applyOk();
    await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });

    const again = await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });
    const reject = await request("POST", `/admin/mentor-applications/${created.id}/reject`, {
      cookie: admin.cookie, body: { reason: "Berubah pikiran" },
    });

    assert.equal(again.status, 409);
    assert.equal(reject.status, 409);
  });

  test("penolakan wajib alasan dan alasan disimpan", async () => {
    const created = await applyOk();
    const empty = await request("POST", `/admin/mentor-applications/${created.id}/reject`, {
      cookie: admin.cookie, body: { reason: "" },
    });
    assert.equal(empty.status, 400);

    const ok = await request("POST", `/admin/mentor-applications/${created.id}/reject`, {
      cookie: admin.cookie, body: { reason: "Pengalaman lomba belum memenuhi syarat" },
    });
    assert.equal(ok.status, 200);
    const row = await prisma.mentorApplication.findUniqueOrThrow({ where: { id: created.id } });
    assert.equal(row.status, "REJECTED");
    assert.equal(row.reviewNote, "Pengalaman lomba belum memenuhi syarat");
  });

  test("hanya admin yang bisa menyetujui", async () => {
    const created = await applyOk();
    const { cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });
    assert.equal(res.status, 403);
  });
});

describe("tier dan kuota mentor (FR-70)", () => {
  test("admin mengubah tier dan kuota mentor yang sudah ada", async () => {
    const created = await applyOk();
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "budi.mentor@gmail.com" } });
    await request("POST", `/admin/mentor-applications/${created.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });
    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });

    const res = await request("PATCH", `/admin/mentors/${mentor.id}`, {
      cookie: admin.cookie, body: { tier: "VETERAN", weeklyQuota: 5 },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.tier, "VETERAN");
    assert.equal(res.body.data.weeklyQuota, 5);
  });

  test("mentor tidak ditemukan dijawab 404, dan peserta biasa 403", async () => {
    const notFound = await request("PATCH", "/admin/mentors/tidak-ada", {
      cookie: admin.cookie, body: { weeklyQuota: 2 },
    });
    assert.equal(notFound.status, 404);

    const { cookie } = await createUser({ campusId: base.campus.id });
    const denied = await request("PATCH", "/admin/mentors/tidak-ada", { cookie, body: { weeklyQuota: 2 } });
    assert.equal(denied.status, 403);
  });
});

describe("foto publik mentor (avatarUrl)", () => {
  const approve = (id: string) =>
    request("POST", `/admin/mentor-applications/${id}/approve`, {
      cookie: admin.cookie, body: { tier: "ACE", weeklyQuota: 2 },
    });

  test("ACC mengisi avatarUrl ke foto publik mentor, dan fotonya bisa diunduh tanpa login", async () => {
    const created = await applyOk();
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "budi.mentor@gmail.com" } });
    await approve(created.id);

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: account.user.id } });
    assert.equal(user.avatarUrl, `/api/mentors/${mentor.id}/photo`);

    const photo = await requestBytes(`/mentors/${mentor.id}/photo`);
    assert.equal(photo.status, 200);
    assert.equal(photo.headers.get("content-type"), "image/png");
    const original = await prisma.mentorFile.findFirstOrThrow({ where: { applicationId: created.id, kind: "PHOTO" } });
    assert.deepEqual(photo.bytes, Buffer.from(original.data));
  });

  test("mentor dari luar kampus mendapat avatarUrl saat pertama kali login", async () => {
    const created = await applyOk();
    await approve(created.id);

    const user = await resolveUser({
      email: "budi.mentor@gmail.com", sub: "sub-foto-luar", name: "Budi", picture: "https://example.com/g.png",
    } as TokenPayload);

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(user.avatarUrl, `/api/mentors/${mentor.id}/photo`);
  });

  test("tanpa foto, avatarUrl tidak diubah dan foto dijawab 404", async () => {
    const res = await apply({}, { cv: named(PDF(), "cv.pdf") });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "budi.mentor@gmail.com" } });
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: account.user.id } })).avatarUrl;
    await approve(res.body.data.id);

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });
    const after = (await prisma.user.findUniqueOrThrow({ where: { id: account.user.id } })).avatarUrl;
    assert.equal(after, before);
    const photo = await requestBytes(`/mentors/${mentor.id}/photo`);
    assert.equal(photo.status, 404);
  });

  test("foto dari pengajuan yang belum disetujui tidak bisa diunduh publik", async () => {
    const created = await applyOk();
    const account = await createUser({ campusId: base.campus.id });
    await prisma.mentorApplication.update({ where: { id: created.id }, data: { userId: account.user.id } });
    const mentor = await prisma.mentor.create({
      data: { userId: account.user.id, expertise: [], bio: MOTIVASI, meetUrl: "https://meet.google.com/abc-defg-hij" },
    });

    const photo = await requestBytes(`/mentors/${mentor.id}/photo`);
    assert.equal(photo.status, 404);
    const unknown = await requestBytes("/mentors/tidak-ada/photo");
    assert.equal(unknown.status, 404);
  });
});

describe("perusahaan dan peran mentor", () => {
  test("ACC menyalin perusahaan dan peran dari pengajuan ke profil mentor", async () => {
    const res = await apply(
      { status: "working", company: "PT Contoh Digital", jobRole: "Product Manager" },
      { cv: named(PDF(), "cv.pdf") },
    );
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const account = await createUser({ campusId: base.campus.id });
    await prisma.user.update({ where: { id: account.user.id }, data: { email: "budi.mentor@gmail.com" } });
    await request("POST", `/admin/mentor-applications/${res.body.data.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });
    assert.equal(mentor.company, "PT Contoh Digital");
    assert.equal(mentor.jobRole, "Product Manager");
  });

  test("mentor dari luar kampus juga mendapat perusahaan dan peran saat pertama kali login", async () => {
    const res = await apply(
      { status: "working", company: "PT Contoh Digital", jobRole: "Product Manager" },
      { cv: named(PDF(), "cv.pdf") },
    );
    await request("POST", `/admin/mentor-applications/${res.body.data.id}/approve`, {
      cookie: admin.cookie, body: { tier: "BUDDY", weeklyQuota: 1 },
    });
    const user = await resolveUser({ email: "budi.mentor@gmail.com", sub: "sub-perusahaan", name: "Budi" } as TokenPayload);

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(mentor.company, "PT Contoh Digital");
    assert.equal(mentor.jobRole, "Product Manager");
  });

  test("mentor mengubah perusahaan dan peran sendiri; isian kosong jadi kosong, dan body kosong ditolak", async () => {
    const account = await createUser({ role: "MENTOR", campusId: base.campus.id });
    await prisma.mentor.create({
      data: { userId: account.user.id, expertise: [], bio: MOTIVASI, meetUrl: "https://meet.google.com/abc-defg-hij", company: "PT Lama" },
    });

    const res = await request("PATCH", "/mentors/me/profile", {
      cookie: account.cookie, body: { company: "PT Baru", jobRole: "Konsultan" },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body.data, { company: "PT Baru", jobRole: "Konsultan" });

    const cleared = await request("PATCH", "/mentors/me/profile", { cookie: account.cookie, body: { jobRole: "  " } });
    assert.equal(cleared.status, 200);
    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: account.user.id } });
    assert.equal(mentor.company, "PT Baru");
    assert.equal(mentor.jobRole, null);

    const empty = await request("PATCH", "/mentors/me/profile", { cookie: account.cookie, body: {} });
    assert.equal(empty.status, 400);
  });

  test("peserta biasa tidak bisa mengubah profil mentor", async () => {
    const { cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("PATCH", "/mentors/me/profile", { cookie, body: { company: "PT X" } });
    assert.equal(res.status, 403);
  });
});
