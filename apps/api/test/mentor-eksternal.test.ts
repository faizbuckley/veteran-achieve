// Mentor eksternal (MENTOR tanpa PARTICIPANT) tidak boleh memakai API khusus mahasiswa.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, resetDb, seedBase, startApi, stopApi, type Account } from "./helpers.js";

let external: Account;
let student: Account;
let studentMentor: Account;
let admin: Account;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  const base = await seedBase();
  external = await createUser({ role: "MENTOR" });
  await prisma.mentor.create({ data: { userId: external.user.id, expertise: [], bio: "Mentor uji", meetUrl: "" } });
  student = await createUser({ campusId: base.campus.id });
  studentMentor = await createUser({ campusId: base.campus.id });
  await prisma.userRole.create({ data: { userId: studentMentor.user.id, role: "MENTOR" } });
  admin = await createUser({ role: "ADMIN" });
});

// ID sembarang cukup: penjaga peran berjalan sebelum data dicari.
const STUDENT_ONLY: [string, string][] = [
  ["GET", "/me/bookmarks"],
  ["GET", "/me/lobbies"],
  ["GET", "/me/competitions"],
  ["GET", "/me/sessions"],
  ["GET", "/lobbies"],
  ["GET", "/lobbies/x"],
  ["POST", "/lobbies"],
  ["POST", "/lobbies/by-code/x/join"],
  ["POST", "/kegiatan/x/bookmark"],
  ["DELETE", "/kegiatan/x/bookmark"],
  ["GET", "/kegiatan/x/participants"],
  ["PUT", "/kegiatan/x/participation"],
  ["DELETE", "/kegiatan/x/participation"],
  ["POST", "/mentorings"],
  ["GET", "/mentorings"],
  ["POST", "/mentoring-sessions/x/withdraw"],
  ["GET", "/membership/me"],
  ["POST", "/membership/checkout"],
  ["POST", "/payments/simulate/x"],
  ["GET", "/users?q=ab"],
  ["GET", "/users/x"],
  ["GET", "/reports/x/file"],
];

describe("API khusus mahasiswa", () => {
  test("mentor eksternal dijawab 403", async () => {
    for (const [method, path] of STUDENT_ONLY) {
      const res = await request(method, path, { cookie: external.cookie });
      assert.equal(res.status, 403, `${method} ${path}`);
      assert.equal(res.body.error.code, "FORBIDDEN", `${method} ${path}`);
    }
  });

  test("mahasiswa, mahasiswa sekaligus mentor, dan admin tidak ditolak", async () => {
    for (const account of [student, studentMentor, admin]) {
      for (const [method, path] of STUDENT_ONLY) {
        const res = await request(method, path, { cookie: account.cookie });
        assert.notEqual(res.body?.error?.code, "FORBIDDEN", `${account.user.name} ${method} ${path}`);
      }
    }
  });

  test("mentor eksternal tetap bisa memakai akun dan data publik", async () => {
    const paths = [
      "/me", "/me/notifications", "/master/faculties",
      "/kegiatan?jenis=LOMBA", "/mentors", "/mentors/me/competitions",
    ];
    for (const path of paths) {
      const res = await request("GET", path, { cookie: external.cookie });
      assert.equal(res.status, 200, path);
    }
  });
});
