// FR-58: pengingat H-7, H-3, dan H-1 untuk lobby yang belum terkunci, dan keputusan lanjut atau bubar.
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, request, startApi, stopApi, subscribePro } from "./helpers.js";
import { act, createdLobby, join, lobbyWorld, view } from "./lobby-helpers.js";

let w: Awaited<ReturnType<typeof lobbyWorld>>;

before(startApi);
after(stopApi);
beforeEach(async () => {
  w = await lobbyWorld();
  await subscribePro(w.host.user.id, w.base.pro.id);
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const lombaIn = (ms: number) => w.lomba({ deadline: new Date(Date.now() + ms), visibleUntil: new Date(Date.now() + ms) });
const inbox = (cookie: string) => request("GET", "/me/notifications", { cookie });

describe("pengingat H-7, H-3, dan H-1 (FR-58)", () => {
  test("anggota tim diingatkan H-7 sekali, walau notifikasi dibuka berkali-kali", async () => {
    const event = await lombaIn(6 * DAY);
    const lobby = await createdLobby(w.host, event.id);
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    const first = await inbox(member.cookie);
    const reminders = first.body.data.filter((n: { type: string }) => n.type === "LOBBY_DEADLINE");
    assert.equal(reminders.length, 1);
    assert.equal(reminders[0].title, "Pendaftaran tutup H-7");

    const second = await inbox(member.cookie);
    assert.equal(second.body.data.filter((n: { type: string }) => n.type === "LOBBY_DEADLINE").length, 1);
  });

  test("tim yang sudah terkunci tidak diingatkan", async () => {
    const event = await lombaIn(2 * DAY);
    const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");
    await act(w.host, `/${lobby.id}/ready`, { ready: true });
    await act(member, `/${lobby.id}/ready`, { ready: true });
    await act(w.host, `/${lobby.id}/lock`);

    const res = await inbox(member.cookie);
    assert.equal(res.body.data.filter((n: { type: string }) => n.type === "LOBBY_DEADLINE").length, 0);
  });
});

describe("keputusan H-1: lanjut atau bubar (FR-58)", () => {
  test("keputusan hanya bisa dibuat 24 jam sebelum tutup pendaftaran", async () => {
    const event = await lombaIn(3 * DAY);
    const lobby = await createdLobby(w.host, event.id);
    const res = await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: w.host.cookie, body: { choice: "BUBAR" } });
    assert.equal(res.status, 409);
  });

  test("lanjut baru berlaku setelah host dan minimal satu anggota setuju", async () => {
    const event = await lombaIn(12 * HOUR);
    const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    const hostOnly = await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: w.host.cookie, body: { choice: "LANJUT" } });
    assert.equal(hostOnly.status, 200);
    assert.notEqual(hostOnly.body.data.status, "LOCKED");

    const agreed = await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: member.cookie, body: { choice: "LANJUT" } });
    assert.equal(agreed.body.data.status, "LOCKED");
  });

  test("bubar disetujui host dan anggota membubarkan lobby", async () => {
    const event = await lombaIn(12 * HOUR);
    const lobby = await createdLobby(w.host, event.id, { slots: 2, rolesNeeded: ["Frontend"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: w.host.cookie, body: { choice: "BUBAR" } });
    const res = await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: member.cookie, body: { choice: "BUBAR" } });
    assert.equal(res.body.data.status, "DISBANDED");
  });

  test("lanjut ditolak bila anggota belum mencapai minimal lomba", async () => {
    const event = await w.lomba({ teamSizeMin: 3, deadline: new Date(Date.now() + 12 * HOUR), visibleUntil: new Date(Date.now() + 12 * HOUR) });
    const lobby = await createdLobby(w.host, event.id, { slots: 3, rolesNeeded: ["Frontend", "UI/UX"] });
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: w.host.cookie, body: { choice: "LANJUT" } });
    const res = await request("POST", `/lobbies/${lobby.id}/decision`, { cookie: member.cookie, body: { choice: "LANJUT" } });
    assert.equal(res.status, 409);
    // Minimal 3 anggota belum tercapai (baru 2), jadi lobby tetap OPEN.
    assert.equal((await view(w.host, lobby.id)).body.data.status, "OPEN");
  });

  test("pengingat H-1 menyebut keputusan lanjut atau bubar", async () => {
    const event = await lombaIn(12 * HOUR);
    const lobby = await createdLobby(w.host, event.id);
    const member = await w.person();
    await join(w.host, member, lobby.id, "Frontend");

    const res = await inbox(w.host.cookie);
    const h1 = res.body.data.find((n: { title: string }) => n.title === "Pendaftaran tutup H-1");
    assert.ok(h1, "pengingat H-1 harus dibuat");
    assert.match(h1.body, /lanjut atau bubar/);
    assert.ok(createUser);
  });
});
