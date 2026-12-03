// Perbaikan pada route yang tersisa dari review: publish lomba belum lengkap, GET admin,
// profil baru tanpa skill, dan isian biaya yang tidak valid.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, createLomba, prisma, request, resetDb, seedBase, startApi, stopApi } from "./helpers.js";

let base: Awaited<ReturnType<typeof seedBase>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  await resetDb();
  base = await seedBase();
  admin = await createUser({ role: "ADMIN" });
});

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const lombaBody = (overrides: Record<string, unknown> = {}) => ({
  jenis: "LOMBA", title: "Lomba Uji", organizer: "Panitia",
  description: "Deskripsi lomba untuk test.", mode: "ONLINE",
  registerUrl: "https://example.com/daftar", categoryId: base.category.id, tingkat: "NASIONAL",
  tipePeserta: "INDIVIDU", registrationOpenAt: iso(1), deadline: iso(10), announcementAt: iso(20),
  requirements: "Mahasiswa aktif", ...overrides,
});

describe("publish lomba", () => {
  test("lomba lama yang belum lengkap tidak bisa dipublikasikan", async () => {
    const old = await createLomba(admin.user.id, base.category.id, { published: false });
    const res = await request("POST", `/admin/kegiatan/${old.id}/publish`, {
      cookie: admin.cookie, body: { published: true },
    });

    assert.equal(res.status, 409);
    assert.ok(res.body.error.message.includes("requirements") || res.body.error.message.length > 0);
    const row = await prisma.kegiatan.findUniqueOrThrow({ where: { id: old.id } });
    assert.equal(row.published, false);
  });

  test("lomba yang sudah lengkap bisa dipublikasikan", async () => {
    const created = await request("POST", "/admin/kegiatan", { cookie: admin.cookie, body: lombaBody() });
    const res = await request("POST", `/admin/kegiatan/${created.body.data.id}/publish`, {
      cookie: admin.cookie, body: { published: true },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.published, true);
  });

  test("menarik lomba dari tayang tidak perlu cek kelengkapan", async () => {
    const old = await createLomba(admin.user.id, base.category.id);
    const res = await request("POST", `/admin/kegiatan/${old.id}/publish`, {
      cookie: admin.cookie, body: { published: false },
    });

    assert.equal(res.status, 200);
  });
});

describe("GET admin kegiatan", () => {
  test("lomba lama menampilkan timeline sebagai daftar kosong, bukan null", async () => {
    const old = await createLomba(admin.user.id, base.category.id);
    const detail = await request("GET", `/admin/kegiatan/${old.id}`, { cookie: admin.cookie });
    const list = await request("GET", "/admin/kegiatan", { cookie: admin.cookie });

    assert.deepEqual(detail.body.data.timeline, []);
    assert.deepEqual(list.body.data.find((k: { id: string }) => k.id === old.id).timeline, []);
  });
});

describe("pesan dan isian lomba", () => {
  test("PATCH lomba lama menyebut kolom wajib dengan pesan Indonesia", async () => {
    const old = await createLomba(admin.user.id, base.category.id);
    const res = await request("PATCH", `/admin/kegiatan/${old.id}`, {
      cookie: admin.cookie, body: { title: "Judul baru" },
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.requirements, "Wajib diisi");
  });

  test("total hadiah berisi spasi dianggap kosong, boolean ditolak", async () => {
    const blank = await request("POST", "/admin/kegiatan", {
      cookie: admin.cookie, body: lombaBody({ prizePool: "   " }),
    });
    assert.equal(blank.status, 201);
    assert.equal(blank.body.data.prizePool, null);

    const flag = await request("POST", "/admin/kegiatan", {
      cookie: admin.cookie, body: lombaBody({ prizePool: true }),
    });
    assert.equal(flag.status, 400);
    assert.ok(flag.body.error.fields.prizePool);
  });
});

describe("profil baru", () => {
  test("profil tanpa skill disimpan sebagai daftar kosong di database, bukan NULL", async () => {
    const { user, cookie } = await createUser({ campusId: base.campus.id });
    const res = await request("PATCH", "/me/profile", { cookie, body: { mainRole: "Backend" } });
    assert.equal(res.status, 200);

    const [row] = await prisma.$queryRaw<{ skills: string[] | null }[]>`
      SELECT skills FROM "SkillProfile" WHERE "userId" = ${user.id}`;
    assert.deepEqual(row.skills, []);
  });
});
