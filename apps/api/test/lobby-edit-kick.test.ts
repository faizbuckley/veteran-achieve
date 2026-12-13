// FR-93 (host mengubah lobby) dan FR-94 (kick dengan alasan wajib, notifikasi, riwayat lobby).
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { prisma, startApi, stopApi, subscribePro } from "./helpers.js";
import { NOTE, act, createdLobby, join, lobbyRow, lobbyWorld, memberStatus, view } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;
let lobby: { id: string };

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
  lobby = await createdLobby(w.host, w.event.id); // 3 slot: host + Frontend + UI/UX
});

const edit = (body: unknown, who = w.host) => act(who, `/${lobby.id}/edit`, body);
const KICK = { reason: "TIDAK_COCOK", note: "Bidangnya beda dengan kebutuhan tim" };

async function lockTeam() {
  const a = await w.person();
  await join(w.host, a, lobby.id, "Frontend");
  await act(w.host, `/${lobby.id}/ready`);
  await act(a, `/${lobby.id}/ready`);
  assert.equal((await act(w.host, `/${lobby.id}/lock`)).status, 200);
  return a;
}

describe("edit lobby (FR-93)", () => {
  test("host mengubah nama, kapasitas, dan role; tercatat di riwayat", async () => {
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");

    const res = await edit({ teamName: "Tim Rajawali", slots: 4, openRoles: ["UI/UX", "Data"] });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.teamName, "Tim Rajawali");
    assert.equal(res.body.data.slots, 4);
    assert.deepEqual(res.body.data.openRoles, ["UI/UX", "Data"]);
    assert.deepEqual((await lobbyRow(lobby.id)).rolesNeeded, ["Frontend", "UI/UX", "Data"]);
    assert.match(res.body.data.history[0].message, /Tim Rajawali.*kapasitas 3 ke 4/);
  });

  test("anggota biasa tidak bisa edit", async () => {
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");
    assert.equal((await edit({ teamName: "Tim Anggota" }, a)).status, 403);
  });

  test("kapasitas tidak boleh di bawah jumlah anggota atau di atas batas cabang", async () => {
    const a = await w.person();
    const b = await w.person();
    await join(w.host, a, lobby.id, "Frontend");
    await join(w.host, b, lobby.id, "UI/UX");

    const below = await edit({ slots: 2, openRoles: [] });
    assert.equal(below.status, 400);
    assert.ok(below.body.error.fields.slots);
    assert.equal((await edit({ slots: 5, openRoles: ["A", "B"] })).status, 400); // maks. 4
  });

  test("jumlah role harus sama dengan slot kosong", async () => {
    const res = await edit({ slots: 4 });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.openRoles);
  });

  test("mengurangi slot sampai penuh: status FULL dan permintaan menunggu ditolak", async () => {
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");
    const asker = await w.person();
    assert.equal((await act(asker, `/${lobby.id}/join-requests`, { role: "UI/UX", note: NOTE })).status, 201);

    const res = await edit({ slots: 2, openRoles: [] });

    assert.equal(res.body.data.status, "FULL");
    assert.equal(await memberStatus(lobby.id, asker.user.id), "REJECTED");
  });

  test("role yang dihapus menolak permintaan untuk role itu", async () => {
    const asker = await w.person();
    await act(asker, `/${lobby.id}/join-requests`, { role: "UI/UX", note: NOTE });

    const res = await edit({ openRoles: ["Frontend", "Data"] });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    const row = await prisma.lobbyMember.findUniqueOrThrow({
      where: { lobbyId_userId: { lobbyId: lobby.id, userId: asker.user.id } },
    });
    assert.equal(row.status, "REJECTED");
  });

  test("setelah Terkunci: nama boleh, kapasitas dan role tidak", async () => {
    await lockTeam();
    assert.equal((await edit({ teamName: "Tim Final" })).status, 200);
    assert.equal((await edit({ slots: 3, openRoles: ["Data"] })).status, 409);
  });

  test("body kosong ditolak", async () => {
    assert.equal((await edit({})).status, 400);
  });
});

describe("kick dengan alasan (FR-94)", () => {
  test("alasan dan keterangan wajib", async () => {
    const a = await w.person();
    await join(w.host, a, lobby.id, "Frontend");

    const none = await act(w.host, `/${lobby.id}/kick/${a.user.id}`);
    assert.equal(none.status, 400);
    assert.ok(none.body.error.fields.reason && none.body.error.fields.note);
    const short = await act(w.host, `/${lobby.id}/kick/${a.user.id}`, { reason: "LAINNYA", note: "pendek" });
    assert.equal(short.status, 400);
    assert.equal(await memberStatus(lobby.id, a.user.id), "ACCEPTED");
  });

  test("anggota keluar, dapat notifikasi beralasan, tercatat di riwayat, Siap di-reset", async () => {
    const a = await w.person("Budi");
    const b = await w.person();
    await join(w.host, a, lobby.id, "Frontend");
    await join(w.host, b, lobby.id, "UI/UX");
    await act(w.host, `/${lobby.id}/ready`);
    await act(b, `/${lobby.id}/ready`);

    const res = await act(w.host, `/${lobby.id}/kick/${a.user.id}`, KICK);

    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(await memberStatus(lobby.id, a.user.id), "KICKED");
    assert.ok((await lobbyRow(lobby.id)).members.every((m) => !m.ready));
    const notif = await prisma.notification.findFirstOrThrow({ where: { userId: a.user.id, type: "LOBBY_KICKED" } });
    assert.match(notif.body, /Bidang atau skill tidak cocok.*Bidangnya beda/);
    assert.match(res.body.data.history[0].message, /Budi.*Bidang atau skill tidak cocok/);

    // Yang dikeluarkan melihat alasannya, tetapi tidak melihat riwayat tim.
    const mine = (await view(a, lobby.id)).body.data;
    assert.equal(mine.me.kick.reason, "Bidang atau skill tidak cocok");
    assert.equal(mine.history, undefined);
  });

  test("membatalkan undangan tidak butuh alasan", async () => {
    const a = await w.person();
    await act(w.host, "/" + lobby.id + "/invites", { userId: a.user.id, role: "Frontend" });
    assert.equal((await act(w.host, `/${lobby.id}/kick/${a.user.id}`)).status, 200);
  });

  test("tidak bisa kick setelah Terkunci", async () => {
    const a = await lockTeam();
    assert.equal((await act(w.host, `/${lobby.id}/kick/${a.user.id}`, KICK)).status, 409);
  });
});
