import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import { pageQuery } from "../../schemas/pagination.js";
import { profileInput } from "../../schemas/profile.js";
import { data, errors, json, noContent, ok, paged, secured } from "../common.js";
import { bookmarkItem, bookmarkQuota, me, myLobbyCard } from "../models.js";

// Daftar bookmark membawa kuota di dalam meta.
const bookmarkList = z.strictObject({
  data: z.array(bookmarkItem),
  meta: z.strictObject({
    page: z.int(),
    limit: z.int(),
    total: z.int(),
    totalPages: z.int(),
    quota: bookmarkQuota,
  }),
});

export const mePaths: ZodOpenApiPathsObject = {
  "/me": {
    get: {
      tags: ["Me"],
      operationId: "getMe",
      summary: "Profil sendiri, peran, paket aktif, dan pemakaian",
      security: secured,
      responses: { "200": ok(data(me)), ...errors(401) },
    },
    delete: {
      tags: ["Me"],
      operationId: "deleteAccount",
      summary: "Hapus akun",
      description:
        "Tidak bisa dibatalkan. Akun dianonimkan, cookie dihapus, dan pengguna keluar dari semua lobby aktif.",
      security: secured,
      responses: { "204": noContent, ...errors(401) },
    },
  },
  "/me/profile": {
    patch: {
      tags: ["Me"],
      operationId: "updateProfile",
      summary: "Ubah profil",
      description:
        "Kirim hanya kolom yang diubah. `mainRole` wajib saat pertama kali mengisi skill, portofolio, " +
        "atau riwayat. Mengisi `studyProgramId` otomatis mengisi fakultasnya.",
      security: secured,
      requestBody: { required: true, content: json(profileInput) },
      responses: { "200": ok(data(me)), ...errors(400, 401) },
    },
  },
  "/me/bookmarks": {
    get: {
      tags: ["Me"],
      operationId: "listMyBookmarks",
      summary: "Bookmark saya, terbaru dulu",
      security: secured,
      requestParams: { query: pageQuery },
      responses: { "200": ok(bookmarkList), ...errors(400, 401) },
    },
  },
  "/me/lobbies": {
    get: {
      tags: ["Me"],
      operationId: "listMyLobbies",
      summary: "Lobby yang saya ikuti atau tunggu, termasuk undangan",
      security: secured,
      requestParams: { query: pageQuery },
      responses: { "200": ok(paged(myLobbyCard)), ...errors(400, 401) },
    },
  },
};
