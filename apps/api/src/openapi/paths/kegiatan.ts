import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import { listQuery } from "../../schemas/kegiatan.js";
import {
  data, errors, forbiddenAs, idParam, noContent, ok, paged, secured,
} from "../common.js";
import { bookmarkQuota, category, kegiatanCard, kegiatanDetail } from "../models.js";

const bookmarked = data(z.strictObject({ kegiatanId: z.string(), quota: bookmarkQuota }));

export const kegiatanPaths: ZodOpenApiPathsObject = {
  "/kegiatan": {
    get: {
      tags: ["Kegiatan"],
      operationId: "listKegiatan",
      summary: "Daftar lomba atau seminar yang tayang",
      description:
        "Hanya yang sudah dipublikasikan dan belum lewat waktu. `q` mencari judul atau penyelenggara.",
      requestParams: { query: listQuery },
      responses: { "200": ok(paged(kegiatanCard)), ...errors(400) },
    },
  },
  "/kegiatan/{id}": {
    get: {
      tags: ["Kegiatan"],
      operationId: "getKegiatan",
      summary: "Detail kegiatan",
      requestParams: { path: idParam },
      responses: { "200": ok(data(kegiatanDetail)), ...errors(404) },
    },
  },
  "/kegiatan/{id}/bookmark": {
    post: {
      tags: ["Kegiatan"],
      operationId: "addBookmark",
      summary: "Bookmark lomba",
      description: "Hanya lomba yang tayang; seminar belum bisa di-bookmark.",
      security: secured,
      requestParams: { path: idParam },
      responses: {
        "201": ok(bookmarked, "Bookmark baru"),
        "200": ok(bookmarked, "Sudah ada sebelumnya"),
        ...errors(400, 401, 404),
        ...forbiddenAs("`QUOTA_EXCEEDED`: batas bookmark paket tercapai"),
      },
    },
    delete: {
      tags: ["Kegiatan"],
      operationId: "removeBookmark",
      summary: "Hapus bookmark",
      description: "Tetap `204` walaupun belum di-bookmark.",
      security: secured,
      requestParams: { path: idParam },
      responses: { "204": noContent, ...errors(401) },
    },
  },
  "/categories": {
    get: {
      tags: ["Kegiatan"],
      operationId: "listCategories",
      summary: "Kategori lomba",
      responses: { "200": ok(data(z.array(category))) },
    },
  },
};
