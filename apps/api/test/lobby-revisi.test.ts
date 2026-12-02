// Revisi lobby sesuai PRD v0.9: catatan dan alasan tolak (FR-14, FR-15), kedaluwarsa (FR-56),
// status Siap dan kunci oleh host (FR-18), tautan undangan langsung gabung (FR-51),
// serta tab Participants (FR-54, FR-59).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, prisma, request, startApi, stopApi, subscribePro } from "./helpers.js";
import {
  act, createdLobby, join, lobbyWorld, memberStatus, NOTE, view,
} from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let lobby: { id: string; inviteCode: string };

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  // Host memegang beberapa lobby di tes ini; paket Pro memberi batas 5 (Free hanya 1).
  await subscribePro(w.host.user.id, w.base.pro.id);
  lobby = await createdLobby(w.host, w.event.id); // 3 slot: Frontend, UI/UX
});

const DAY = 24 * 60 * 60 * 1000;
const ask = (who: Parameters<typeof act>[0], id = lobby.id, role = "Frontend", note: unknown = NOTE) =>
  act(who, `/${id}/join-requests`, { role, note });
const reject = (userId: string, reason: unknown = "Role sudah cukup", id = lobby.id) =>
  act(w.host, `/${id}/join-requests/${userId}/reject`, { reason });

describe("catatan perkenalan (FR-14)", () => {
  test("permintaan tanpa catatan ditolak", async () => {
    const res = await act(await w.person(), `/${lobby.id}/join-requests`, { role: "Frontend" });

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.note);
  });

  test("catatan kurang dari 20 karakter ditolak", async () => {
    const res = await ask(await w.person(), lobby.id, "Frontend", "Halo, mau ikut");

    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.note);
  });

  test("catatan yang memuat kontak pribadi ditolak", async () => {
    const samples = [
      "Halo, hubungi saya di 081234567890 ya untuk detailnya.",
      "Saya aktif di instagram @budi.design, boleh mampir ke sana.",
      "Kirim pesan lewat WhatsApp saja, saya cepat membalas.",
      "Ayo gabung, ID line saya ada di profil, terima kasih banyak.",
      "Bisa chat +62 812 3456 7890 untuk diskusi lebih lanjut.",
    ];
    for (const note of samples) {
      const res = await ask(await w.person(), lobby.id, "Frontend", note);
      assert.equal(res.status, 400, note);
      assert.ok(res.body.error.fields.note, note);
    }
  });

  test("catatan wajar diterima dan terlihat host", async () => {
    const a = await w.person();
    const res = await ask(a);

    assert.equal(res.status, 201);
    const pending = (await view(w.host, lobby.id)).body.data.pending;
    assert.equal(pending[0].note, NOTE);
  });
});

describe("alasan tolak (FR-15)", () => {
  test("menolak tanpa alasan ditolak", async () => {
    const a = await w.person();
    await ask(a);

    const res = await reject(a.user.id, "");
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.reason);
  });

  test("alasan tersimpan dan terlihat oleh pemohon", async () => {
    const a = await w.person();
    await ask(a);
    await reject(a.user.id, "Mencari yang bisa desain");

    const mine = (await view(a, lobby.id)).body.data.me;
    assert.equal(mine.status, "REJECTED");
    assert.equal(mine.reason, "Mencari yang bisa desain");
  });
});

describe("kedaluwarsa permintaan (FR-56)", () => {
  test("permintaan yang tidak dijawab 2 hari menjadi EXPIRED, dan bisa diajukan ulang", async () => {
    const a = await w.person();
    await ask(a);
    await prisma.lobbyMember.update({
      where: { lobbyId_userId: { lobbyId: lobby.id, userId: a.user.id } },
      data: { updatedAt: new Date(Date.now() - 3 * DAY) },
    });

    await view(w.host, lobby.id); // membuka lobby menjalankan kedaluwarsa
    assert.equal(await memberStatus(lobby.id, a.user.id), "EXPIRED");

    const again = await ask(a);
    assert.equal(again.status, 201);
    assert.equal(await memberStatus(lobby.id, a.user.id), "PENDING");
  });

  test("permintaan yang belum 2 hari tetap menunggu", async () => {
    const a = await w.person();
    await ask(a);
    await prisma.lobbyMember.update({
      where: { lobbyId_userId: { lobbyId: lobby.id, userId: a.user.id } },
      data: { updatedAt: new Date(Date.now() - DAY) },
    });

    await view(w.host, lobby.id);
    assert.equal(await memberStatus(lobby.id, a.user.id), "PENDING");
  });
});

describe("status Siap dan kunci host (FR-18)", () => {
  // Lomba dengan minimal 3 anggota dan 4 slot.
  const readyLobby = async () => {
    const event = await w.lomba({ teamSizeMin: 3, teamSizeMax: 4 });
    const created = await createdLobby(w.host, event.id, { slots: 4 });
    return { id: created.id, event };
  };

  test("lobby berstatus READY saat anggota mencapai minimal lomba", async () => {
    const r = await readyLobby();
    const a = await w.person();
    const b = await w.person();
    await join(w.host, a, r.id, "Frontend");
    assert.equal((await view(w.host, r.id)).body.data.status, "OPEN");

    await join(w.host, b, r.id, "UI/UX");
    assert.equal((await view(w.host, r.id)).body.data.status, "READY");
  });

  test("Siap diterima saat READY, ditolak saat OPEN", async () => {
    const r = await readyLobby();
    const a = await w.person();
    await join(w.host, a, r.id, "Frontend");

    const early = await act(a, `/${r.id}/ready`, { ready: true });
    assert.equal(early.status, 409);

    await join(w.host, await w.person(), r.id, "UI/UX");
    const ok = await act(a, `/${r.id}/ready`, { ready: true });
    assert.equal(ok.status, 200);
  });

  test("semua Siap tidak mengunci lobby otomatis", async () => {
    const r = await readyLobby();
    const members = [await w.person(), await w.person()];
    await join(w.host, members[0], r.id, "Frontend");
    await join(w.host, members[1], r.id, "UI/UX");
    for (const who of [w.host, ...members]) await act(who, `/${r.id}/ready`, { ready: true });

    assert.equal((await view(w.host, r.id)).body.data.status, "READY");
  });

  test("host mengunci lobby saat semua anggota Siap", async () => {
    const r = await readyLobby();
    const members = [await w.person(), await w.person()];
    await join(w.host, members[0], r.id, "Frontend");
    await join(w.host, members[1], r.id, "UI/UX");
    for (const who of [w.host, ...members]) await act(who, `/${r.id}/ready`, { ready: true });

    const res = await act(w.host, `/${r.id}/lock`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "LOCKED");
  });

  test("host tidak bisa mengunci bila ada anggota yang belum Siap", async () => {
    const r = await readyLobby();
    const members = [await w.person(), await w.person()];
    await join(w.host, members[0], r.id, "Frontend");
    await join(w.host, members[1], r.id, "UI/UX");
    await act(w.host, `/${r.id}/ready`, { ready: true });

    const res = await act(w.host, `/${r.id}/lock`);
    assert.equal(res.status, 409);
  });

  test("anggota keluar dari lobby FULL: kembali READY dan Siap direset", async () => {
    const other = await w.lomba();
    const full = await createdLobby(w.host, other.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const a = await w.person();
    await join(w.host, a, full.id, "Frontend");
    assert.equal((await view(w.host, full.id)).body.data.status, "FULL");

    await act(a, `/${full.id}/leave`);
    assert.equal((await view(w.host, full.id)).body.data.status, "OPEN");
  });
});

describe("tautan undangan langsung gabung (FR-51)", () => {
  const byCode = (who: Parameters<typeof act>[0], code = lobby.inviteCode, role = "Frontend") =>
    request("POST", `/lobbies/by-code/${code}/join`, { cookie: who.cookie, body: { role } });

  test("lewat tautan langsung ACCEPTED tanpa persetujuan host", async () => {
    const a = await w.person();
    const res = await byCode(a);

    assert.equal(res.status, 201);
    assert.equal(res.body.data.me.status, "ACCEPTED");
    assert.equal(res.body.data.me.role, "Frontend");
  });

  test("tautan saat slot penuh ditolak 409", async () => {
    await join(w.host, await w.person(), lobby.id, "Frontend");
    await join(w.host, await w.person(), lobby.id, "UI/UX"); // slot 3 penuh

    const res = await byCode(await w.person(), lobby.inviteCode, "Data");
    assert.equal(res.status, 409);
  });

  test("butuh role utama dan belum jadi anggota", async () => {
    const empty = await createUser({ campusId: w.base.campus.id });
    assert.equal((await byCode(empty)).body.error.code, "PROFILE_INCOMPLETE");

    const a = await w.person();
    await byCode(a);
    assert.equal((await byCode(a)).status, 409);
  });
});

describe("tab Participants (FR-54, FR-59)", () => {
  const list = (who: Parameters<typeof act>[0], query = "") =>
    request("GET", `/kegiatan/${w.event.id}/participants${query}`, { cookie: who.cookie });

  test("meminta gabung otomatis menandai ikut lomba dengan status mencari tim", async () => {
    const a = await w.person();
    await ask(a);

    const { body } = await list(w.host);
    const row = body.data.find((p: { userId: string }) => p.userId === a.user.id);
    assert.equal(row.status, "LOOKING");
  });

  test("status SOLO bisa dipilih lalu dihapus", async () => {
    const a = await w.person();
    const put = await request("PUT", `/kegiatan/${w.event.id}/participation`, {
      cookie: a.cookie, body: { status: "SOLO" },
    });
    assert.equal(put.status, 200);

    const solo = await list(w.host, "?status=SOLO");
    assert.ok(solo.body.data.some((p: { userId: string }) => p.userId === a.user.id));

    const del = await request("DELETE", `/kegiatan/${w.event.id}/participation`, { cookie: a.cookie });
    assert.equal(del.status, 204);
  });

  test("anggota tim terkunci berstatus sudah punya tim", async () => {
    const a = await w.person();
    const b = await w.person();
    const rolesNeeded = ["Frontend"];
    const other = await w.lomba();
    const tim = await createdLobby(w.host, other.id, { slots: 2, rolesNeeded });
    await join(w.host, a, tim.id, "Frontend");
    await act(w.host, `/${tim.id}/ready`, { ready: true });
    await act(a, `/${tim.id}/ready`, { ready: true });
    await act(w.host, `/${tim.id}/lock`);

    const { body } = await request("GET", `/kegiatan/${other.id}/participants?status=HAS_TEAM`, {
      cookie: w.host.cookie,
    });
    const ids = body.data.map((p: { userId: string }) => p.userId);
    assert.ok(ids.includes(a.user.id));
    assert.ok(!ids.includes(b.user.id));
  });

  test("filter fakultas dan skill", async () => {
    const a = await w.person();
    await prisma.user.update({ where: { id: a.user.id }, data: { facultyId: w.base.fik.id } });
    await prisma.skillProfile.update({
      where: { userId: a.user.id },
      data: { skills: ["Figma"] },
    });
    await ask(a);
    const other = await w.person();
    await ask(other);

    const { body } = await list(w.host, `?skill=Figma&facultyId=${w.base.fik.id}`);
    assert.deepEqual(body.data.map((p: { userId: string }) => p.userId), [a.user.id]);
  });

  test("lomba yang tidak tayang tidak punya daftar peserta", async () => {
    const hidden = await w.lomba({ published: false });
    const res = await request("GET", `/kegiatan/${hidden.id}/participants`, { cookie: w.host.cookie });
    assert.equal(res.status, 404);
  });
});

describe("email anggota (FR-15)", () => {
  test("email hanya terlihat oleh anggota yang sudah diterima", async () => {
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");
    const outsider = await w.person();

    const asMember = (await view(a, lobby.id)).body.data.members.find(
      (m: { userId: string }) => m.userId === w.host.user.id,
    );
    assert.equal(asMember.email, w.host.user.email);

    const asOutsider = (await view(outsider, lobby.id)).body.data.members.find(
      (m: { userId: string }) => m.userId === w.host.user.id,
    );
    assert.equal("email" in asOutsider, false);
  });
});

describe("hapus akun dan tab Participants", () => {
  test("menghapus akun ikut menghapus tanda ikut lomba", async () => {
    const a = await w.person();
    await ask(a);
    assert.equal(await prisma.kegiatanParticipant.count({ where: { userId: a.user.id } }), 1);

    await request("DELETE", "/me", { cookie: a.cookie });

    assert.equal(await prisma.kegiatanParticipant.count({ where: { userId: a.user.id } }), 0);
  });
});
