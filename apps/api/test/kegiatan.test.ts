import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  createLomba, createUser, prisma, request, resetDb, seedBase, startApi, stopApi,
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

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const lombaBody = (overrides: Record<string, unknown> = {}) => ({
  jenis: "LOMBA",
  title: "Lomba Uji",
  organizer: "Panitia",
  description: "Deskripsi lomba untuk test.",
  mode: "ONLINE",
  registerUrl: "https://example.com/daftar",
  categoryId: base.category.id,
  tingkat: "NASIONAL",
  tipePeserta: "TIM",
  teamSizeMin: 2,
  teamSizeMax: 4,
  registrationOpenAt: iso(1),
  deadline: iso(10),
  announcementAt: iso(20),
  requirements: "Mahasiswa aktif",
  ...overrides,
});

const create = (body: unknown) =>
  request("POST", "/admin/kegiatan", { cookie: admin.cookie, body });

describe("POST /admin/kegiatan: kolom lomba PRD v0.9", () => {
  test("menyimpan semua kolom baru", async () => {
    const res = await create(
      lombaBody({
        prizePool: 5_000_000,
        guidebookUrl: "https://example.com/guidebook",
        timeline: [{ label: "Penyisihan", date: iso(12) }],
      }),
    );

    assert.equal(res.status, 201);
    assert.equal(res.body.data.prizePool, 5_000_000);
    assert.equal(res.body.data.guidebookUrl, "https://example.com/guidebook");
    assert.equal(res.body.data.requirements, "Mahasiswa aktif");
    assert.equal(res.body.data.teamSizeMin, 2);
    assert.equal(res.body.data.region, null);
    assert.equal(res.body.data.timeline.length, 1);
    assert.equal(res.body.data.timeline[0].label, "Penyisihan");
    assert.ok(res.body.data.registrationOpenAt);
    assert.ok(res.body.data.announcementAt);
  });

  test("tanggal buka harus sebelum tutup, pengumuman sesudah tutup", async () => {
    const late = await create(lombaBody({ registrationOpenAt: iso(11) }));
    assert.equal(late.status, 400);
    assert.ok(late.body.error.fields.registrationOpenAt);

    const early = await create(lombaBody({ announcementAt: iso(9) }));
    assert.equal(early.status, 400);
    assert.ok(early.body.error.fields.announcementAt);
  });

  test("minimal anggota wajib untuk tim, 2 sampai maksimal", async () => {
    for (const body of [
      lombaBody({ teamSizeMin: 5 }),
      lombaBody({ teamSizeMin: undefined }),
      lombaBody({ teamSizeMin: 1 }),
    ]) {
      const res = await create(body);
      assert.equal(res.status, 400);
      assert.ok(res.body.error.fields.teamSizeMin);
    }
  });

  test("lomba individu menyimpan ukuran tim null", async () => {
    const res = await create(lombaBody({ tipePeserta: "INDIVIDU" }));

    assert.equal(res.status, 201);
    assert.equal(res.body.data.teamSizeMin, null);
    assert.equal(res.body.data.teamSizeMax, null);
  });

  test("wilayah wajib untuk offline dan hybrid, dikosongkan untuk online", async () => {
    for (const mode of ["OFFLINE", "HYBRID"]) {
      const res = await create(lombaBody({ mode }));
      assert.equal(res.status, 400);
      assert.ok(res.body.error.fields.region);
    }
    const offline = await create(lombaBody({ mode: "OFFLINE", region: "JAWA" }));
    assert.equal(offline.status, 201);
    assert.equal(offline.body.data.region, "JAWA");

    const online = await create(lombaBody({ mode: "ONLINE", region: "JAWA" }));
    assert.equal(online.status, 201);
    assert.equal(online.body.data.region, null);
  });

  test("tanggal wajib yang kosong ditolak, bukan menjadi tahun 1970", async () => {
    const nulled = await create(lombaBody({ registrationOpenAt: null }));
    assert.equal(nulled.status, 400);
    assert.ok(nulled.body.error.fields.registrationOpenAt);

    const blank = await create(lombaBody({ announcementAt: "" }));
    assert.equal(blank.status, 400);
    assert.ok(blank.body.error.fields.announcementAt);
  });

  test("total hadiah kosong jadi null, terlalu besar ditolak", async () => {
    const blank = await create(lombaBody({ prizePool: "" }));
    assert.equal(blank.status, 201);
    assert.equal(blank.body.data.prizePool, null);

    const huge = await create(lombaBody({ prizePool: 3_000_000_000 }));
    assert.equal(huge.status, 400);
    assert.ok(huge.body.error.fields.prizePool);

    const fee = await create(lombaBody({ fee: 3_000_000_000 }));
    assert.equal(fee.status, 400);
    assert.ok(fee.body.error.fields.fee);
  });

  test("timeline maksimal 10 baris dan guidebook harus http/https", async () => {
    const rows = Array.from({ length: 11 }, (_, i) => ({ label: `Tahap ${i + 1}`, date: iso(12) }));
    const long = await create(lombaBody({ timeline: rows }));
    assert.equal(long.status, 400);
    assert.ok(long.body.error.fields.timeline);

    const link = await create(lombaBody({ guidebookUrl: "javascript:alert(1)" }));
    assert.equal(link.status, 400);
    assert.ok(link.body.error.fields.guidebookUrl);
  });

  test("kolom prize lama tidak dikenal lagi", async () => {
    const res = await create(lombaBody({ prize: "Rp5 juta" }));

    assert.equal(res.status, 400);
  });
});

describe("PATCH /admin/kegiatan/:id", () => {
  test("lomba lama meminta kolom wajib yang kosong, tidak menyimpan 1970", async () => {
    const old = await createLomba(admin.user.id, base.category.id);
    const res = await request("PATCH", `/admin/kegiatan/${old.id}`, {
      cookie: admin.cookie,
      body: { title: "Judul baru" },
    });

    assert.equal(res.status, 400);
    for (const field of ["registrationOpenAt", "announcementAt", "requirements"]) {
      assert.ok(res.body.error.fields[field], `${field} harus diminta`);
    }
    const row = await prisma.kegiatan.findUniqueOrThrow({ where: { id: old.id } });
    assert.equal(row.registrationOpenAt, null);
    assert.equal(row.title, old.title);
  });
});

describe("GET /kegiatan: kartu dan filter PRD v0.9", () => {
  const list = (query = "") => request("GET", `/kegiatan${query}`);
  const day = (days: number) => new Date(Date.now() + days * 86_400_000);

  test("filter wilayah hanya mengembalikan lomba di wilayah itu", async () => {
    const jawa = await createLomba(admin.user.id, base.category.id, { mode: "OFFLINE", region: "JAWA" });
    await createLomba(admin.user.id, base.category.id, { mode: "OFFLINE", region: "JABODETABEK" });

    const res = await list("?region=JAWA");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((item: { id: string }) => item.id), [jawa.id]);
  });

  test("wilayah yang tidak dikenal dijawab 400", async () => {
    const res = await list("?region=BANDUNG");

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.region);
  });

  test("kartu memuat tanggal buka, total hadiah, dan wilayah; tanpa prize", async () => {
    const open = day(-1);
    await createLomba(admin.user.id, base.category.id, {
      registrationOpenAt: open, prizePool: 1_000_000, mode: "OFFLINE", region: "LUAR_JAWA",
    });

    const [card] = (await list()).body.data;

    assert.equal(card.registrationOpenAt, open.toISOString());
    assert.equal(card.prizePool, 1_000_000);
    assert.equal(card.region, "LUAR_JAWA");
    assert.equal("prize" in card, false);
  });

  test("lomba yang belum buka pendaftaran tetap tampil", async () => {
    const soon = await createLomba(admin.user.id, base.category.id, { registrationOpenAt: day(3) });

    const ids = (await list()).body.data.map((item: { id: string }) => item.id);

    assert.ok(ids.includes(soon.id));
  });
});

describe("GET /kegiatan/:id: detail PRD v0.9", () => {
  test("memuat syarat, timeline, guidebook, pengumuman, dan jumlah anggota", async () => {
    const announcementAt = new Date(Date.now() + 20 * 86_400_000);
    const timeline = [{ label: "Penyisihan", date: new Date(Date.now() + 12 * 86_400_000).toISOString() }];
    const lomba = await createLomba(admin.user.id, base.category.id, {
      tipePeserta: "TIM", teamSizeMin: 2, teamSizeMax: 4, requirements: "Mahasiswa aktif",
      timeline, guidebookUrl: "https://example.com/guidebook", announcementAt,
    });

    const { body } = await request("GET", `/kegiatan/${lomba.id}`);

    assert.equal(body.data.requirements, "Mahasiswa aktif");
    assert.deepEqual(body.data.timeline, timeline);
    assert.equal(body.data.guidebookUrl, "https://example.com/guidebook");
    assert.equal(body.data.announcementAt, announcementAt.toISOString());
    assert.equal(body.data.teamSizeMin, 2);
    assert.equal(body.data.teamSizeMax, 4);
  });

  test("lomba lama tanpa timeline mengirim daftar kosong, bukan null", async () => {
    const old = await createLomba(admin.user.id, base.category.id);

    const { body } = await request("GET", `/kegiatan/${old.id}`);

    assert.deepEqual(body.data.timeline, []);
  });
});

describe("tanggal yang bukan teks ISO atau Date", () => {
  test("angka dan boolean ditolak, bukan menjadi tahun 1970", async () => {
    for (const value of [0, false, [2027], "Penyisihan 5"]) {
      const res = await create(lombaBody({ registrationOpenAt: value }));
      assert.equal(res.status, 400, JSON.stringify(value));
      assert.ok(res.body.error.fields.registrationOpenAt, JSON.stringify(value));
    }
    const row = await create(lombaBody({ timeline: [{ label: "Penyisihan", date: 0 }] }));
    assert.equal(row.status, 400);
    assert.ok(Object.keys(row.body.error.fields).some((key) => key.startsWith("timeline")));
  });

  test("PATCH lomba lama dengan tanggal 0 tidak menyimpan 1970", async () => {
    const old = await createLomba(admin.user.id, base.category.id);
    const res = await request("PATCH", `/admin/kegiatan/${old.id}`, {
      cookie: admin.cookie,
      body: { registrationOpenAt: 0, announcementAt: iso(30), requirements: "Syarat" },
    });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.registrationOpenAt);
    const row = await prisma.kegiatan.findUniqueOrThrow({ where: { id: old.id } });
    assert.equal(row.registrationOpenAt, null);
  });

  test("tanggal tanpa jam (YYYY-MM-DD) dan tanpa zona waktu tetap diterima", async () => {
    const dateOnly = iso(1).slice(0, 10);
    const local = iso(2).slice(0, 19);
    const res = await create(lombaBody({ registrationOpenAt: dateOnly, announcementAt: local.replace(/^\d{4}-\d{2}-\d{2}/, iso(20).slice(0, 10)) }));

    assert.equal(res.status, 201);
  });
});
