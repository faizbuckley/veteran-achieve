// Siapa yang boleh masuk lewat Google: admin dari seed, mentor yang disetujui, dan mahasiswa UPNVJ.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import type { TokenPayload } from "google-auth-library";
import { resolveUser } from "../src/routes/auth.js";
import { prisma, resetDb, seedBase, startApi, stopApi } from "./helpers.js";

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
});

const google = (email: string, sub = `sub-${email}`) =>
  ({ email, sub, name: "Pengguna" } as TokenPayload);

describe("login Google: hanya admin, mentor, dan mahasiswa UPNVJ", () => {
  test("akun Gmail biasa yang tidak terdaftar ditolak", async () => {
    await assert.rejects(resolveUser(google("orang@gmail.com")), { message: "domain_not_allowed" });
    assert.equal(await prisma.user.count(), 0);
  });

  test("email dosen atau domain kampus lain ditolak", async () => {
    await assert.rejects(resolveUser(google("dosen@upnvj.ac.id")), { message: "domain_not_allowed" });
  });

  test("mahasiswa UPNVJ dibuat sebagai peserta", async () => {
    const base = await seedBase();
    const user = await resolveUser(google(`budi@${base.campus.emailDomain}`));
    const roles = await prisma.userRole.findMany({ where: { userId: user.id } });
    assert.equal(user.campusId, base.campus.id);
    assert.deepEqual(roles.map((r) => r.role), ["PARTICIPANT"]);
  });

  test("admin dari seed masuk dengan email Gmail-nya dan googleSub diganti", async () => {
    // Seed menyimpan admin dengan googleSub sementara "pending:<email>".
    await prisma.user.create({
      data: {
        email: "admin.lomba@gmail.com",
        googleSub: "pending:admin.lomba@gmail.com",
        name: "Admin",
        roles: { create: { role: "ADMIN" } },
      },
    });

    const user = await resolveUser(google("admin.lomba@gmail.com", "sub-admin-asli"));

    assert.equal(user.googleSub, "sub-admin-asli");
    const roles = await prisma.userRole.findMany({ where: { userId: user.id } });
    assert.ok(roles.some((r) => r.role === "ADMIN"));
  });

  test("mentor yang sudah disetujui masuk dan menjadi mentor", async () => {
    await prisma.mentorApplication.create({
      data: {
        email: "mentor.luar@gmail.com", fullName: "Mentor Luar", whatsapp: "081234567890",
        currentStatus: "BEKERJA", fields: ["Business Plan"], motivation: "Berbagi pengalaman lomba",
        achievements: [], availability: "Sab · pagi", meetUrl: "https://meet.google.com/abc-defg-hij",
        consent: true, status: "APPROVED", tier: "ACE", weeklyQuota: 2,
      },
    });

    const user = await resolveUser(google("mentor.luar@gmail.com"));

    const mentor = await prisma.mentor.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(mentor.tier, "ACE");
    assert.equal(mentor.weeklyQuota, 2);
  });

  test("pengajuan mentor yang masih menunggu ditolak dengan pesan yang sesuai", async () => {
    await prisma.mentorApplication.create({
      data: {
        email: "tunggu@gmail.com", fullName: "Menunggu", whatsapp: "081234567890",
        currentStatus: "BEKERJA", fields: ["Desain Grafis"], motivation: "Ingin membimbing",
        achievements: [], availability: "Min · sore", meetUrl: "https://meet.google.com/abc-defg-hij",
        consent: true, status: "PENDING",
      },
    });

    await assert.rejects(resolveUser(google("tunggu@gmail.com")), { message: "mentor_pending" });
  });

  test("akun yang sudah dihapus tidak bisa masuk lagi", async () => {
    await prisma.user.create({
      data: {
        email: "hapus@mahasiswa.upnvj.ac.id", googleSub: "sub-hapus", name: "Dihapus",
        deletedAt: new Date(),
      },
    });

    await assert.rejects(resolveUser(google("hapus@mahasiswa.upnvj.ac.id", "sub-hapus")), { message: "account_deleted" });
  });
});
