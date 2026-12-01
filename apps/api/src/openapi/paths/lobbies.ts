import type { ZodOpenApiOperationObject, ZodOpenApiPathsObject } from "zod-openapi";
import {
  browseQuery, createLobbyInput, inviteInput, joinInput, readyInput,
} from "../../schemas/lobby.js";
import {
  data, errors, forbiddenAs, idParam, idUserParam, json, ok, paged, secured,
} from "../common.js";
import { lobbyCard, lobbyDetail, lobbyPreview } from "../models.js";
import { z } from "zod";

const detail = (description = "Keadaan lobby terbaru") => ok(data(lobbyDetail), description);

const joinForbidden = forbiddenAs(
  "`FORBIDDEN` (bukan akun peserta), `PROFILE_INCOMPLETE` (role utama kosong), " +
    "atau `QUOTA_EXCEEDED` (batas lobby aktif tercapai)",
);

// Aksi POST pada satu lobby: semuanya membalas detail lobby terbaru.
function action(
  operation: Pick<ZodOpenApiOperationObject, "operationId" | "summary" | "description" | "requestBody"> & {
    responses: ZodOpenApiOperationObject["responses"];
    params?: z.ZodObject;
  },
) {
  const { params = idParam, ...rest } = operation;
  return {
    post: { tags: ["Lobby"], security: secured, requestParams: { path: params }, ...rest },
  };
}

export const lobbyPaths: ZodOpenApiPathsObject = {
  "/lobbies": {
    get: {
      tags: ["Lobby"],
      operationId: "browseLobbies",
      summary: "Cari lobby yang masih OPEN",
      description:
        "`role` harus ditulis persis seperti di `openRoles`. `facultyId` dan `studyProgramId` mengacu pada host.",
      security: secured,
      requestParams: { query: browseQuery },
      responses: { "200": ok(paged(lobbyCard)), ...errors(400, 401) },
    },
    post: {
      tags: ["Lobby"],
      operationId: "createLobby",
      summary: "Buat lobby",
      description:
        "Hanya untuk lomba tim yang tayang. `slots` termasuk host dan tidak melebihi `teamSizeMax`; " +
        "`rolesNeeded` berisi tepat `slots - 1` role.",
      security: secured,
      requestBody: { required: true, content: json(createLobbyInput) },
      responses: {
        "201": detail("Lobby dibuat"),
        ...errors(400, 401, 404, 409),
        ...joinForbidden,
      },
    },
  },
  "/lobbies/by-code/{code}": {
    get: {
      tags: ["Lobby"],
      operationId: "previewLobbyByCode",
      summary: "Pratinjau lobby dari tautan undangan",
      description: "Tanpa login, tanpa data anggota.",
      requestParams: { path: z.object({ code: z.string() }) },
      responses: { "200": ok(data(lobbyPreview)), ...errors(404, 429) },
    },
  },
  "/lobbies/{id}": {
    get: {
      tags: ["Lobby"],
      operationId: "getLobby",
      summary: "Detail lobby (dipakai polling)",
      description:
        "Panggil tiap 3-5 detik. Server mengirim `ETag`; jangan pasang `If-None-Match` secara manual.",
      security: secured,
      requestParams: { path: idParam },
      responses: {
        "200": detail("Detail lobby"),
        "304": { description: "Tidak ada perubahan" },
        ...errors(401, 404),
      },
    },
  },
  "/lobbies/{id}/join-requests": action({
    operationId: "requestJoinLobby",
    summary: "Minta gabung",
    requestBody: { required: true, content: json(joinInput) },
    responses: {
      "201": detail("Permintaan terkirim"),
      ...errors(400, 401, 404, 409),
      ...joinForbidden,
    },
  }),
  "/lobbies/{id}/join-requests/{userId}/accept": action({
    operationId: "acceptJoinRequest",
    summary: "Host menerima permintaan",
    params: idUserParam,
    responses: { "200": detail(), ...errors(401, 403, 404, 409) },
  }),
  "/lobbies/{id}/join-requests/{userId}/reject": action({
    operationId: "rejectJoinRequest",
    summary: "Host menolak permintaan",
    params: idUserParam,
    responses: { "200": detail(), ...errors(401, 403, 404) },
  }),
  "/lobbies/{id}/invites": action({
    operationId: "inviteToLobby",
    summary: "Host mengundang pengguna",
    requestBody: { required: true, content: json(inviteInput) },
    responses: { "201": detail("Undangan terkirim"), ...errors(400, 401, 403, 404, 409) },
  }),
  "/lobbies/{id}/invites/accept": action({
    operationId: "acceptInvite",
    summary: "Terima undangan",
    responses: { "200": detail(), ...errors(401, 404, 409), ...joinForbidden },
  }),
  "/lobbies/{id}/invites/reject": action({
    operationId: "rejectInvite",
    summary: "Tolak undangan",
    responses: { "200": detail(), ...errors(401, 404) },
  }),
  "/lobbies/{id}/invite-code/regenerate": action({
    operationId: "regenerateInviteCode",
    summary: "Host membuat kode undangan baru",
    description: "Kode lama langsung tidak berlaku.",
    responses: { "200": detail(), ...errors(401, 403, 404, 409) },
  }),
  "/lobbies/{id}/leave": action({
    operationId: "leaveLobby",
    summary: "Keluar, atau batalkan permintaan gabung",
    description: "Bila host keluar, status host pindah ke anggota terlama.",
    responses: { "200": detail(), ...errors(401, 404, 409) },
  }),
  "/lobbies/{id}/kick/{userId}": action({
    operationId: "kickMember",
    summary: "Host mengeluarkan anggota, atau membatalkan undangan",
    params: idUserParam,
    responses: { "200": detail(), ...errors(401, 403, 404, 409) },
  }),
  "/lobbies/{id}/ready": action({
    operationId: "setReady",
    summary: "Tandai siap atau batal siap",
    description: "Hanya saat `FULL`. Bila semua anggota siap, lobby menjadi `LOCKED` (final).",
    requestBody: { required: false, content: json(readyInput) },
    responses: { "200": detail(), ...errors(400, 401, 404, 409) },
  }),
  "/lobbies/{id}/disband": action({
    operationId: "disbandLobby",
    summary: "Host membubarkan lobby",
    responses: { "200": detail(), ...errors(401, 403, 404, 409) },
  }),
};
