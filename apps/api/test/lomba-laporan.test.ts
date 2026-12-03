// Lomba Saya dan Lapor Hasil (FR-60 sampai FR-64).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, requestForm, subscribePro, startApi, stopApi } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld, view } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let admin: Awaited<ReturnType<typeof createUser>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
  admin = await createUser({ role: "ADMIN" });
});

const PDF = () => new Blob([Buffer.from("%PDF-1.4 bukti uji")], { type: "application/pdf" });
const named = (blob: Blob, name: string) => Object.assign(blob, { name });
const DAY = 86_400_000;

// Tim terkunci untuk lomba baru: host dan satu anggota.
async function lockedTeam() {
  const event = await w.lomba({ teamSizeMin: 2 });
  const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
  const member = await w.person();
  await join(w.host, member, lobby.id, "Frontend");
  await act(w.host, `/${lobby.id}/ready`, { ready: true });
  await act(member, `/${lobby.id}/ready`, { ready: true });
  assert.equal((await act(w.host, `/${lobby.id}/lock`)).status, 200);
  return { lobbyId: lobby.id, kegiatanId: event.id, member };
}

const report = (cookie: string, lobbyId: string, fields: Record<string, string>, file?: Blob) =>
  requestForm("POST", `/lobbies/${lobbyId}/reports`, {
    cookie,
    fields,
    files: file ? { file: named(file, "bukti.pdf") } : undefined,
  });

describe("laporan tim (FR-60, FR-61, FR-62)", () => {
  test("sudah daftar: anggota mana pun melapor dengan bukti, langsung tercatat", async () => {
    const team = await lockedTeam();
    const res = await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" }, PDF());

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "APPROVED");
  });

  test("bukti pendaftaran hanya bisa dilaporkan sekali per tim, dan wajib berkas", async () => {
    const team = await lockedTeam();
    const noFile = await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" });
    assert.equal(noFile.status, 400);
    assert.ok(noFile.body.error.fields.file);

    await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" }, PDF());
    const again = await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" }, PDF());
    assert.equal(again.status, 409);
  });

  test("lolos tahap wajib nama tahap dan langsung tercatat", async () => {
    const team = await lockedTeam();
    const missing = await report(team.member.cookie, team.lobbyId, { kind: "STAGE" });
    assert.equal(missing.status, 400);
    assert.ok(missing.body.error.fields.stageName);

    const ok = await report(team.member.cookie, team.lobbyId, { kind: "STAGE", stageName: "Penyisihan" });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.status, "APPROVED");
  });

  test("hasil akhir wajib peringkat dan sertifikat, dan menunggu verifikasi admin", async () => {
    const team = await lockedTeam();
    const noRank = await report(team.member.cookie, team.lobbyId, { kind: "RESULT" }, PDF());
    assert.equal(noRank.status, 400);
    assert.ok(noRank.body.error.fields.rank);

    const noFile = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_1" });
    assert.equal(noFile.status, 400);

    const ok = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_1" }, PDF());
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.status, "PENDING");

    const second = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_2" }, PDF());
    assert.equal(second.status, 409);
  });

  test("hanya anggota tim yang sudah terkunci yang bisa melapor", async () => {
    const event = await w.lomba();
    const open = await createdLobby(w.host, event.id);
    const stranger = await w.person();
    const onOpen = await report(w.host.cookie, open.id, { kind: "STAGE", stageName: "Penyisihan" });
    assert.equal(onOpen.status, 409);

    const team = await lockedTeam();
    const notMember = await report(stranger.cookie, team.lobbyId, { kind: "STAGE", stageName: "Final" });
    assert.equal(notMember.status, 403);
  });

  test("admin menyetujui hasil, lalu prestasi tampil di profil anggota", async () => {
    const team = await lockedTeam();
    const created = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_1" }, PDF());

    const approve = await request("POST", `/admin/team-reports/${created.body.data.id}/approve`, { cookie: admin.cookie });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.data.status, "APPROVED");

    const profile = await request("GET", `/users/${w.host.user.id}`, { cookie: team.member.cookie });
    assert.deepEqual(profile.body.data.achievements.map((a: { rank: string }) => a.rank), ["JUARA_1"]);
  });

  test("admin menolak dengan alasan, dan tim boleh melapor ulang", async () => {
    const team = await lockedTeam();
    const first = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_3" }, PDF());

    const noReason = await request("POST", `/admin/team-reports/${first.body.data.id}/reject`, { cookie: admin.cookie, body: {} });
    assert.equal(noReason.status, 400);

    const rejected = await request("POST", `/admin/team-reports/${first.body.data.id}/reject`, {
      cookie: admin.cookie, body: { reason: "Sertifikat tidak terbaca" },
    });
    assert.equal(rejected.status, 200);

    const again = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "JUARA_3" }, PDF());
    assert.equal(again.status, 201);
  });

  test("hanya laporan yang menunggu yang bisa disetujui admin", async () => {
    const team = await lockedTeam();
    const registered = await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" }, PDF());

    const res = await request("POST", `/admin/team-reports/${registered.body.data.id}/approve`, { cookie: admin.cookie });
    assert.equal(res.status, 409);
  });

  test("berkas laporan hanya bisa dibuka anggota tim dan admin", async () => {
    const team = await lockedTeam();
    const created = await report(team.member.cookie, team.lobbyId, { kind: "RESULT", rank: "FINALIS" }, PDF());
    const url = `/reports/${created.body.data.id}/file`;

    const member = await requestForm("GET", url, { cookie: team.member.cookie });
    assert.equal(member.status, 200);
    assert.match(String(member.headers.get("content-type")), /pdf/);

    const stranger = await createUser({ campusId: w.base.campus.id });
    assert.equal((await requestForm("GET", url, { cookie: stranger.cookie })).status, 403);

    const byAdmin = await requestForm("GET", url, { cookie: admin.cookie });
    assert.equal(byAdmin.status, 200);
  });

  test("Lomba Saya: tab berjalan atau selesai mengikuti tanggal pengumuman", async () => {
    const team = await lockedTeam();
    await prisma.kegiatan.update({ where: { id: team.kegiatanId }, data: { announcementAt: new Date(Date.now() + 5 * DAY) } });
    const running = await request("GET", "/me/competitions", { cookie: team.member.cookie });
    assert.equal(running.body.data[0].tab, "BERJALAN");

    await prisma.kegiatan.update({ where: { id: team.kegiatanId }, data: { announcementAt: new Date(Date.now() - DAY) } });
    const done = await request("GET", "/me/competitions", { cookie: team.member.cookie });
    assert.equal(done.body.data[0].tab, "SELESAI");
    assert.equal(done.body.data[0].lobby.id, team.lobbyId);
  });

  test("pendaftaran dan lolos tahap tampil di Lomba Saya", async () => {
    const team = await lockedTeam();
    await report(team.member.cookie, team.lobbyId, { kind: "REGISTERED" }, PDF());
    await report(team.member.cookie, team.lobbyId, { kind: "STAGE", stageName: "Penyisihan" });

    const { body } = await request("GET", "/me/competitions", { cookie: team.member.cookie });
    const kinds = body.data[0].reports.map((r: { kind: string }) => r.kind).sort();
    assert.deepEqual(kinds, ["REGISTERED", "STAGE"]);
  });
});

describe("tampilan lobby terkunci", () => {
  test("view lobby terkunci tetap bisa dibuka anggota", async () => {
    const team = await lockedTeam();
    assert.equal((await view(team.member, team.lobbyId)).body.data.status, "LOCKED");
  });
});
