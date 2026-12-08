// Aksi pengguna pada lobby. Tiap aksi: kunci baris, periksa aturan, lalu ubah keadaan.
import { randomBytes } from "node:crypto";
import { type Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import {
  badRequest, conflict, forbidden, notFound, profileIncomplete, quotaExceeded,
} from "../lib/errors.js";
import { publicWhere } from "./kegiatan.js";
import {
  admit, disband, findBlocker, inTransaction, type LockedLobby, lockLobby, lockUser,
  markLooking, removeMember,
} from "./lobby-core.js";
import type { CreateLobbyInput } from "../schemas/lobby.js";
import { notify } from "./notify.js";
import { resolveTrack } from "./tracks.js";

type Tx = Prisma.TransactionClient;

const newInviteCode = () => randomBytes(9).toString("base64url");

const memberOf = (lobby: LockedLobby, userId: string) =>
  lobby.members.find((m) => m.userId === userId);

function assertHost(lobby: LockedLobby, userId: string) {
  if (lobby.hostId !== userId) throw forbidden("Hanya host yang bisa melakukan ini");
}

function assertActive(lobby: LockedLobby) {
  if (lobby.status === "LOCKED") throw conflict("Tim sudah terkunci dan tidak bisa diubah");
  if (lobby.status === "DISBANDED") throw conflict("Lobby sudah bubar");
}

// Boleh menambah anggota baru.
function assertOpen(lobby: LockedLobby) {
  assertActive(lobby);
  if (!lobby.kegiatan.published) throw conflict("Lomba sedang tidak tayang");
  if (lobby.status === "FULL") throw conflict("Lobby sudah penuh");
}

function pending(lobby: LockedLobby, userId: string, origin: "REQUEST" | "INVITE") {
  const member = memberOf(lobby, userId);
  if (member?.status !== "PENDING" || member.origin !== origin) {
    throw notFound(origin === "REQUEST" ? "Permintaan tidak ditemukan" : "Undangan tidak ditemukan");
  }
  return member;
}

// Nama role dicocokkan tanpa melihat huruf besar kecil, disimpan sesuai tulisan host.
const findRole = (openRoles: string[], role: string) =>
  openRoles.find((r) => r.toLowerCase() === role.toLowerCase());

function requireOpenRole(lobby: LockedLobby, role: string) {
  const match = findRole(lobby.openRoles, role);
  if (!match) throw badRequest("Input tidak valid", { role: "Role ini tidak sedang dicari" });
  return match;
}

// Syarat masuk lobby: peserta dengan role utama terisi (FR-3). Mengembalikan role utama.
async function requireParticipant(tx: Tx, userId: string) {
  const user = await tx.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { roles: { select: { role: true } }, skillProfile: { select: { mainRole: true } } },
  });
  if (!user?.roles.some((r) => r.role === "PARTICIPANT")) {
    throw forbidden("Lobby hanya untuk akun peserta");
  }
  if (!user.skillProfile) throw profileIncomplete("Isi role utama di profil terlebih dahulu");
  return user.skillProfile.mainRole;
}

// Untuk aksi pengguna atas dirinya sendiri.
async function requireRoom(tx: Tx, userId: string, kegiatanId: string) {
  const { blocker, max } = await findBlocker(tx, userId, kegiatanId);
  if (blocker === "same_event") throw conflict("Kamu sudah punya tim untuk lomba ini");
  if (blocker === "quota") {
    throw quotaExceeded(`Batas ${max} lobby aktif tercapai. Upgrade ke Pro untuk menambah.`);
  }
}

// Deskripsi tim: hanya host, dan hanya selama tim belum terkunci atau bubar.
export const updateDescription = (lobbyId: string, hostId: string, description: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertActive(lobby);
    await tx.lobby.update({ where: { id: lobbyId }, data: { description } });
    return lobbyId;
  });

export async function createLobby(userId: string, input: CreateLobbyInput) {
  const event = await prisma.kegiatan.findFirst({
    where: { id: input.kegiatanId, ...publicWhere() },
    select: {
      jenis: true, tipePeserta: true, title: true, teamSizeMin: true, teamSizeMax: true,
      fee: true, prizePool: true, guidebookUrl: true,
    },
  });
  if (!event) throw notFound("Lomba tidak ditemukan");
  if (event.jenis !== "LOMBA" || event.tipePeserta !== "TIM") {
    throw badRequest("Lobby hanya untuk lomba tim");
  }
  if (input.rolesNeeded.length !== input.slots - 1) {
    throw badRequest("Input tidak valid", {
      rolesNeeded: `Isi ${input.slots - 1} role (satu per slot selain host)`,
    });
  }

  return inTransaction(async (tx) => {
    await lockUser(tx, userId);
    const mainRole = await requireParticipant(tx, userId);
    await requireRoom(tx, userId, input.kegiatanId);
    // Batas slot mengikuti cabang yang dipilih, bukan lomba (FR-79).
    const track = await resolveTrack(tx, input.kegiatanId, input.trackId, event);
    if (input.slots > track.maxMembers) {
      throw badRequest("Input tidak valid", { slots: `Maksimal ${track.maxMembers} untuk cabang ini` });
    }
    const lobby = await tx.lobby.create({
      data: {
        ...input,
        trackId: track.id,
        openRoles: input.rolesNeeded,
        hostId: userId,
        inviteCode: newInviteCode(),
        members: {
          create: {
            userId, origin: "HOST", status: "ACCEPTED", role: mainRole, joinedAt: new Date(),
          },
        },
      },
    });
    await markLooking(tx, input.kegiatanId, userId);
    return lobby.id;
  });
}

export const requestJoin = (lobbyId: string, userId: string, role: string, note: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    const current = memberOf(lobby, userId);
    if (current?.status === "ACCEPTED") throw conflict("Kamu sudah anggota lobby ini");
    if (current?.status === "PENDING") {
      throw conflict(
        current.origin === "INVITE"
          ? "Kamu sudah diundang, terima undangannya"
          : "Permintaanmu masih menunggu host",
      );
    }
    assertOpen(lobby);
    await lockUser(tx, userId);
    await requireParticipant(tx, userId);
    const data = {
      origin: "REQUEST" as const,
      status: "PENDING" as const,
      role: requireOpenRole(lobby, role),
      ready: false,
      joinedAt: null,
      note,
      rejectReason: null,
    };
    await requireRoom(tx, userId, lobby.kegiatanId);
    await tx.lobbyMember.upsert({
      where: { lobbyId_userId: { lobbyId, userId } },
      create: { lobbyId, userId, ...data },
      update: data,
    });
    await markLooking(tx, lobby.kegiatanId, userId);
    await notify(tx, [lobby.hostId], "LOBBY_REQUEST", "Permintaan gabung baru", `Ada yang ingin gabung ke tim ${lobby.teamName} sebagai ${data.role}.`);
  });

export const acceptRequest = (lobbyId: string, hostId: string, userId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertOpen(lobby);
    const member = pending(lobby, userId, "REQUEST");
    if (!findRole(lobby.openRoles, member.role!)) throw conflict(`Role ${member.role} sudah terisi`);
    await lockUser(tx, userId);
    const { blocker } = await findBlocker(tx, userId, lobby.kegiatanId);
    if (blocker === "same_event") throw conflict("Pengguna ini sudah punya tim untuk lomba ini");
    if (blocker === "quota") throw conflict("Pengguna ini sudah mencapai batas lobby aktif");
    await admit(tx, lobby, userId, member.role!);
    await tx.lobby.update({ where: { id: lobbyId }, data: { expiredSinceResponse: 0 } });
    await notify(tx, [userId], "LOBBY_ACCEPTED", "Kamu diterima", `Kamu sekarang anggota tim ${lobby.teamName} sebagai ${member.role}.`);
  });

// FR-15: penolakan wajib menyertakan alasan singkat, yang terlihat oleh pemohon.
export const rejectRequest = (lobbyId: string, hostId: string, userId: string, reason: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    const member = pending(lobby, userId, "REQUEST");
    await tx.lobbyMember.update({
      where: { id: member.id },
      data: { status: "REJECTED", rejectReason: reason },
    });
    await tx.lobby.update({ where: { id: lobbyId }, data: { expiredSinceResponse: 0 } });
    await notify(tx, [userId], "LOBBY_REJECTED", "Permintaan belum diterima", `Tim ${lobby.teamName} belum bisa menerimamu: ${reason}`);
  });

export const invite = (lobbyId: string, hostId: string, userId: string, role: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertOpen(lobby);
    const status = memberOf(lobby, userId)?.status;
    if (status === "ACCEPTED") throw conflict("Pengguna ini sudah anggota lobby");
    if (status === "PENDING") throw conflict("Sudah ada undangan atau permintaan yang menunggu");
    await lockUser(tx, userId); // antre bila akunnya sedang dihapus
    const target = await tx.user.findFirst({
      where: { id: userId, deletedAt: null, roles: { some: { role: "PARTICIPANT" } } },
      select: { id: true },
    });
    if (!target) throw notFound("Pengguna tidak ditemukan");
    const data = {
      origin: "INVITE" as const,
      status: "PENDING" as const,
      role: requireOpenRole(lobby, role),
      ready: false,
      joinedAt: null,
      note: null,
      rejectReason: null,
    };
    await tx.lobbyMember.upsert({
      where: { lobbyId_userId: { lobbyId, userId } },
      create: { lobbyId, userId, ...data },
      update: data,
    });
    await notify(tx, [userId], "LOBBY_INVITE", "Kamu diundang", `Kamu diundang gabung ke tim ${lobby.teamName} sebagai ${data.role}.`);
  });

export const acceptInvite = (lobbyId: string, userId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    const member = pending(lobby, userId, "INVITE");
    assertOpen(lobby);
    if (!findRole(lobby.openRoles, member.role!)) throw conflict(`Role ${member.role} sudah terisi`);
    await lockUser(tx, userId);
    await requireParticipant(tx, userId);
    await requireRoom(tx, userId, lobby.kegiatanId);
    await admit(tx, lobby, userId, member.role!);
  });

export const rejectInvite = (lobbyId: string, userId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    const member = pending(lobby, userId, "INVITE");
    await tx.lobbyMember.update({ where: { id: member.id }, data: { status: "REJECTED" } });
  });

export const leave = (lobbyId: string, userId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    const member = memberOf(lobby, userId);
    // Peminta yang masih menunggu: "keluar" berarti membatalkan permintaan.
    if (member?.status === "PENDING" && member.origin === "REQUEST") {
      await tx.lobbyMember.update({ where: { id: member.id }, data: { status: "LEFT" } });
      return;
    }
    if (member?.status !== "ACCEPTED") throw notFound("Kamu bukan anggota lobby ini");
    assertActive(lobby);
    await removeMember(tx, lobby, userId, "LEFT");
  });

export const kick = (lobbyId: string, hostId: string, userId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertActive(lobby);
    if (userId === hostId) throw conflict("Host tidak bisa mengeluarkan diri sendiri");
    const member = memberOf(lobby, userId);
    if (member?.status === "PENDING" && member.origin === "INVITE") {
      await tx.lobbyMember.update({ where: { id: member.id }, data: { status: "KICKED" } });
      return;
    }
    if (member?.status !== "ACCEPTED") throw notFound("Anggota tidak ditemukan");
    await removeMember(tx, lobby, userId, "KICKED");
  });

// FR-18: Siap aktif sejak anggota mencapai minimal lomba (READY atau FULL).
export const setReady = (lobbyId: string, userId: string, ready: boolean) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    const member = memberOf(lobby, userId);
    if (member?.status !== "ACCEPTED") throw notFound("Kamu bukan anggota lobby ini");
    assertActive(lobby);
    if (lobby.status === "OPEN") {
      throw conflict("Tombol Siap aktif setelah anggota mencapai minimal lomba");
    }
    await tx.lobbyMember.update({ where: { id: member.id }, data: { ready } });
  });

// FR-18: host mengunci tim saat semua anggota sudah Siap. Tidak ada kunci otomatis.
export const lock = (lobbyId: string, hostId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertActive(lobby);
    if (lobby.status === "OPEN") throw conflict("Tim belum cukup anggota untuk dikunci");
    const accepted = lobby.members.filter((m) => m.status === "ACCEPTED");
    if (!accepted.every((m) => m.ready)) throw conflict("Belum semua anggota Siap");
    await tx.lobby.update({ where: { id: lobbyId }, data: { status: "LOCKED" } });
  });

// FR-51: tautan undangan langsung memasukkan pengguna selama slot dan role masih kosong.
export const joinByCode = (inviteCode: string, userId: string, role: string) =>
  inTransaction(async (tx) => {
    const found = await tx.lobby.findUnique({ where: { inviteCode }, select: { id: true } });
    if (!found) throw notFound("Tautan undangan tidak berlaku");
    const lobby = await lockLobby(tx, found.id);
    if (memberOf(lobby, userId)?.status === "ACCEPTED") {
      throw conflict("Kamu sudah anggota lobby ini");
    }
    assertOpen(lobby);
    await lockUser(tx, userId);
    await requireParticipant(tx, userId);
    const roleName = requireOpenRole(lobby, role);
    await requireRoom(tx, userId, lobby.kegiatanId);
    await tx.lobbyMember.upsert({
      where: { lobbyId_userId: { lobbyId: lobby.id, userId } },
      create: {
        lobbyId: lobby.id, userId, origin: "INVITE", status: "PENDING", role: roleName, ready: false,
      },
      update: {
        origin: "INVITE", status: "PENDING", role: roleName, ready: false, joinedAt: null,
        note: null, rejectReason: null,
      },
    });
    await admit(tx, lobby, userId, roleName);
    await markLooking(tx, lobby.kegiatanId, userId);
    return lobby.id;
  });

export const disbandByHost = (lobbyId: string, hostId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertActive(lobby);
    await disband(tx, [lobbyId]);
  });

export const regenerateInviteCode = (lobbyId: string, hostId: string) =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertHost(lobby, hostId);
    assertActive(lobby);
    await tx.lobby.update({ where: { id: lobbyId }, data: { inviteCode: newInviteCode() } });
  });

// FR-58: keputusan H-1. Berlaku setelah host dan minimal satu anggota lain setuju pada pilihan yang sama.
// LANJUT mengunci tim dengan anggota yang ada, asal sudah minimal lomba. BUBAR membubarkan lobby.
export const decideLobby = (lobbyId: string, userId: string, choice: "LANJUT" | "BUBAR") =>
  inTransaction(async (tx) => {
    const lobby = await lockLobby(tx, lobbyId);
    assertActive(lobby);
    const member = memberOf(lobby, userId);
    if (member?.status !== "ACCEPTED") throw forbidden("Hanya anggota tim yang bisa memutuskan");
    const deadline = lobby.kegiatan.deadline;
    const msLeft = deadline ? deadline.getTime() - Date.now() : Number.POSITIVE_INFINITY;
    if (msLeft <= 0 || msLeft > 24 * 3_600_000) {
      throw conflict("Keputusan lanjut atau bubar hanya bisa dibuat 24 jam sebelum pendaftaran tutup");
    }
    await tx.lobbyMember.update({ where: { id: member.id }, data: { vote: choice } });

    const accepted = lobby.members.filter((m) => m.status === "ACCEPTED");
    // Suara yang baru dikirim belum ada di snapshot; masukkan secara manual.
    const votes = new Map(accepted.map((m) => [m.userId, m.userId === userId ? choice : m.vote]));
    const hostVote = votes.get(lobby.hostId) ?? null;
    const others = accepted.filter((m) => m.userId !== lobby.hostId && votes.get(m.userId) === choice);
    const agreed = hostVote === choice && others.length >= 1;
    const recipients = accepted.map((m) => m.userId);

    if (agreed && choice === "BUBAR") {
      await disband(tx, [lobbyId]);
      await notify(tx, recipients, "LOBBY_DECIDED", "Tim dibubarkan", `Tim ${lobby.teamName} dibubarkan setelah keputusan bersama.`);
    } else if (agreed && choice === "LANJUT") {
      const minimum = lobby.track.minMembers;
      if (accepted.length < minimum) {
        throw conflict(`Tim belum mencapai minimal ${minimum} anggota. Pilih bubar atau tunggu anggota baru.`);
      }
      await tx.lobby.update({ where: { id: lobbyId }, data: { status: "LOCKED" } });
      await notify(tx, recipients, "LOBBY_DECIDED", "Tim dikunci", `Tim ${lobby.teamName} dikunci dengan anggota yang ada.`);
    }
    return lobbyId;
  });
