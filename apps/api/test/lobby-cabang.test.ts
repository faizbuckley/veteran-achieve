import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { type Account, createUser, prisma, request, startApi, stopApi } from "./helpers.js";
import { ROLES, act, createdLobby, join, lobbyRow, lobbyWorld } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let admin: Account;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  admin = await createUser({ role: "ADMIN" });
});

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const lombaBody = (categoryId: number, overrides: Record<string, unknown> = {}) => ({
  jenis: "LOMBA",
  title: "Lomba Cabang",
  organizer: "Panitia",
  description: "Deskripsi lomba untuk test.",
  mode: "ONLINE",
  registerUrl: "https://example.com/daftar",
  categoryId,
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

const addTrack = (kegiatanId: string, name: string, overrides: { minMembers?: number; maxMembers?: number } = {}) =>
  prisma.kegiatanTrack.create({
    data: { kegiatanId, name, minMembers: 2, maxMembers: 4, ...overrides },
  });

// Lobby baru di lomba utama; cabang dan tim bisa diganti per test.
const openIn = (body: Record<string, unknown> = {}, who: Account = w.host) =>
  act(who, "", {
    kegiatanId: w.event.id,
    teamName: "Tim Garuda",
    slots: 3,
    rolesNeeded: ROLES.slice(0, 2),
    ...body,
  });

describe("cabang default (FR-79)", () => {
  test("lomba tanpa cabang memakai satu cabang default bernama judul lomba", async () => {
    const res = await openIn();
    assert.equal(res.status, 201, JSON.stringify(res.body));

    const tracks = await prisma.kegiatanTrack.findMany({ where: { kegiatanId: w.event.id } });
    assert.equal(tracks.length, 1);
    assert.equal(tracks[0].name, w.event.title);
    assert.equal(tracks[0].maxMembers, 4);
    assert.equal((await lobbyRow(res.body.data.id)).trackId, tracks[0].id);
  });

  test("admin membuat lomba tim langsung dengan satu cabang sesuai batas tim", async () => {
    const res = await request("POST", "/admin/kegiatan", {
      cookie: admin.cookie,
      body: lombaBody(w.base.category.id, { teamSizeMin: 3, teamSizeMax: 5 }),
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));

    const tracks = await prisma.kegiatanTrack.findMany({ where: { kegiatanId: res.body.data.id } });
    assert.equal(tracks.length, 1);
    assert.equal(tracks[0].name, "Lomba Cabang");
    assert.equal(tracks[0].minMembers, 3);
    assert.equal(tracks[0].maxMembers, 5);
  });

  test("PATCH lomba mengikuti batas tim saat lombanya hanya punya satu cabang", async () => {
    const created = await request("POST", "/admin/kegiatan", {
      cookie: admin.cookie,
      body: lombaBody(w.base.category.id),
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const id = created.body.data.id;

    const res = await request("PATCH", `/admin/kegiatan/${id}`, { cookie: admin.cookie, body: { teamSizeMax: 6 } });
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const track = await prisma.kegiatanTrack.findFirstOrThrow({ where: { kegiatanId: id } });
    assert.equal(track.maxMembers, 6);
  });
});

describe("memilih cabang saat membuat lobby (FR-79)", () => {
  test("lomba dengan lebih dari satu cabang wajib memilih cabang", async () => {
    await addTrack(w.event.id, "Penyisihan");
    await addTrack(w.event.id, "Final");

    const res = await openIn();
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.trackId);
  });

  test("cabang dari lomba lain ditolak", async () => {
    const other = await w.lomba();
    const foreign = await addTrack(other.id, "Lain");

    const res = await openIn({ trackId: foreign.id });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.trackId);
  });

  test("batas slot mengikuti cabang yang dipilih, bukan batas lomba", async () => {
    const short = await addTrack(w.event.id, "Pendek", { maxMembers: 3 });
    await addTrack(w.event.id, "Panjang", { maxMembers: 4 });

    const tooMany = await openIn({ trackId: short.id, slots: 4, rolesNeeded: ROLES });
    assert.equal(tooMany.status, 400);
    assert.ok(tooMany.body.error.fields.slots);

    const fits = await openIn({ trackId: short.id, slots: 3 });
    assert.equal(fits.status, 201, JSON.stringify(fits.body));
  });

  test("LANJUT dihitung dari minimal anggota cabang (FR-18)", async () => {
    await addTrack(w.event.id, "Tiga", { minMembers: 3, maxMembers: 4 });
    const lobby = await createdLobby(w.host, w.event.id, { slots: 4, rolesNeeded: ROLES });
    assert.equal((await lobbyRow(lobby.id)).status, "OPEN");

    await join(w.host, await w.person(), lobby.id, "Frontend");
    assert.equal((await lobbyRow(lobby.id)).status, "OPEN");

    await join(w.host, await w.person(), lobby.id, "UI/UX");
    assert.equal((await lobbyRow(lobby.id)).status, "READY");
  });
});

describe("cabang di daftar lomba publik", () => {
  test("daftar lomba memuat cabang beserta batas tim dan format", async () => {
    await addTrack(w.event.id, "Penyisihan", { maxMembers: 3 });
    await addTrack(w.event.id, "Final", { maxMembers: 4 });

    const res = await request("GET", "/kegiatan?jenis=LOMBA&limit=50");
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const item = res.body.data.find((row: { id: string }) => row.id === w.event.id);
    assert.deepEqual(
      item.tracks.map((t: { name: string; maxMembers: number }) => [t.name, t.maxMembers]),
      [["Penyisihan", 3], ["Final", 4]],
    );
    assert.ok("mode" in item.tracks[0]);
    assert.ok(!("_count" in item.tracks[0]), "jumlah lobby tidak ikut ke publik");
  });
});

describe("daftar dan hapus cabang", () => {
  test("daftar lobby bisa difilter per cabang", async () => {
    const a = await addTrack(w.event.id, "A");
    const b = await addTrack(w.event.id, "B");
    const other = await w.person();

    assert.equal((await openIn({ trackId: a.id, teamName: "Tim A" })).status, 201);
    assert.equal((await openIn({ trackId: b.id, teamName: "Tim B" }, other)).status, 201);

    const res = await request("GET", `/lobbies?trackId=${a.id}`, { cookie: w.host.cookie });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body.data.map((l: { teamName: string }) => l.teamName), ["Tim A"]);
  });

  test("cabang yang dipakai lobby tidak bisa dihapus, cabang kosong bisa", async () => {
    const used = await addTrack(w.event.id, "Dipakai");
    const free = await addTrack(w.event.id, "Kosong");
    assert.equal((await openIn({ trackId: used.id })).status, 201);

    const blocked = await request("DELETE", `/admin/kegiatan/${w.event.id}/tracks/${used.id}`, {
      cookie: admin.cookie,
    });
    assert.equal(blocked.status, 409);

    const removed = await request("DELETE", `/admin/kegiatan/${w.event.id}/tracks/${free.id}`, {
      cookie: admin.cookie,
    });
    assert.equal(removed.status, 204);
  });

  test("admin menambah cabang: min tidak boleh lebih besar dari maks, nama tidak boleh ganda", async () => {
    const path = `/admin/kegiatan/${w.event.id}/tracks`;

    const bad = await request("POST", path, {
      cookie: admin.cookie,
      body: { name: "X", minMembers: 5, maxMembers: 3 },
    });
    assert.equal(bad.status, 400);

    const first = await request("POST", path, {
      cookie: admin.cookie,
      body: { name: "Penyisihan", minMembers: 2, maxMembers: 4 },
    });
    assert.equal(first.status, 201, JSON.stringify(first.body));

    const dup = await request("POST", path, {
      cookie: admin.cookie,
      body: { name: "Penyisihan", minMembers: 2, maxMembers: 4 },
    });
    assert.equal(dup.status, 409);
  });

  test("batas maks cabang tidak bisa diturunkan di bawah lobby aktif yang sudah ada", async () => {
    const track = await addTrack(w.event.id, "Besar", { maxMembers: 4 });
    assert.equal((await openIn({ trackId: track.id, slots: 4, rolesNeeded: ROLES })).status, 201);

    const path = `/admin/kegiatan/${w.event.id}/tracks/${track.id}`;
    const blocked = await request("PATCH", path, { cookie: admin.cookie, body: { maxMembers: 3 } });
    assert.equal(blocked.status, 409);

    const allowed = await request("PATCH", path, { cookie: admin.cookie, body: { maxMembers: 5 } });
    assert.equal(allowed.status, 200, JSON.stringify(allowed.body));
  });

  test("lobby yang sudah dibubarkan tidak menghalangi penurunan batas maks", async () => {
    const track = await addTrack(w.event.id, "Bubar", { maxMembers: 4 });
    const res = await openIn({ trackId: track.id, slots: 4, rolesNeeded: ROLES });
    assert.equal(res.status, 201);
    await prisma.lobby.update({ where: { id: res.body.data.id }, data: { status: "DISBANDED" } });

    const path = `/admin/kegiatan/${w.event.id}/tracks/${track.id}`;
    const ok = await request("PATCH", path, { cookie: admin.cookie, body: { maxMembers: 2 } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
  });
});
