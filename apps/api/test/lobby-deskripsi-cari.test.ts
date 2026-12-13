// Deskripsi tim (host mengubah, selama belum terkunci) dan pencarian nama tim atau judul lomba di Cari Tim.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { request, startApi, stopApi, subscribePro } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld, view } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
});

const createWithBody = (cookie: string, body: Record<string, unknown>) =>
  request("POST", "/lobbies", { cookie, body });
const browse = (cookie: string, query = "") => request("GET", `/lobbies${query}`, { cookie });
const patch = (cookie: string, id: string, body: unknown) => request("PATCH", `/lobbies/${id}`, { cookie, body });
const ids = (res: { body: { data: { id: string }[] } }) => res.body.data.map((l) => l.id);

describe("deskripsi tim", () => {
  test("disimpan saat membuat lobby dan tampil di detail; kosong jika tidak diisi", async () => {
    const created = await createWithBody(w.host.cookie, {
      kegiatanId: w.event.id, teamName: "Tim Garuda", slots: 3, rolesNeeded: ["Frontend", "UI/UX"],
      description: "  Kami cari yang suka rapi dan tepat waktu.  ",
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal((await view(w.host, created.body.data.id)).body.data.description, "Kami cari yang suka rapi dan tepat waktu.");

    // Host hanya boleh punya satu tim per lomba, jadi tim kedua memakai lomba lain.
    const plain = await createdLobby(w.host, (await w.lomba()).id, { teamName: "Tim Tanpa Deskripsi" });
    assert.equal((await view(w.host, plain.id)).body.data.description, "");
  });

  test("lebih dari 500 karakter ditolak", async () => {
    const res = await createWithBody(w.host.cookie, {
      kegiatanId: w.event.id, teamName: "Tim Panjang", slots: 2, rolesNeeded: ["Frontend"], description: "x".repeat(501),
    });
    assert.equal(res.status, 400);
  });

  test("host mengubah deskripsi; anggota biasa ditolak", async () => {
    const lobby = await createdLobby(w.host, w.event.id);
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    const denied = await patch(member.cookie, lobby.id, { description: "Dari anggota" });
    assert.equal(denied.status, 403);

    const ok = await patch(w.host.cookie, lobby.id, { description: "Deskripsi baru" });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.description, "Deskripsi baru");
  });

  test("tim yang sudah terkunci tetap bisa diubah deskripsinya (FR-93)", async () => {
    const lobby = await createdLobby(w.host, w.event.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");
    await act(w.host, `/${lobby.id}/ready`, { ready: true });
    await act(member, `/${lobby.id}/ready`, { ready: true });
    assert.equal((await act(w.host, `/${lobby.id}/lock`)).status, 200);

    const res = await patch(w.host.cookie, lobby.id, { description: "Sudah terkunci" });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.description, "Sudah terkunci");
  });
});

describe("cari tim di Cari Tim", () => {
  test("cocok dengan nama tim atau judul lomba, tidak peka huruf besar-kecil", async () => {
    const hackathon = await w.lomba({ title: "Hackathon Garuda Nasional" });
    const karya = await w.lomba({ title: "Lomba Karya Tulis" });
    const byTeam = await createdLobby(w.host, karya.id, { teamName: "Tim Rajawali" });
    const other = await w.person();
    const byLomba = await createdLobby(other, hackathon.id, { teamName: "Tim Biasa" });

    assert.deepEqual(ids(await browse(w.host.cookie, "?q=rajawali")), [byTeam.id]);
    assert.deepEqual(ids(await browse(w.host.cookie, "?q=GARUDA")), [byLomba.id]);
    assert.equal(ids(await browse(w.host.cookie, "?q=tidakada")).length, 0);
    assert.equal(ids(await browse(w.host.cookie, "?q=%20%20")).length >= 2, true, "kosong dianggap tanpa filter");
  });
});
