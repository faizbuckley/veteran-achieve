import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import {
  adminListQuery, kegiatanInput, lombaSchema, publishInput, seminarSchema,
} from "../../schemas/kegiatan.js";
import { data, errors, idParam, json, noContent, ok, paged, secured } from "../common.js";
import { adminKegiatanDetail, adminKegiatanItem, kegiatanRecord } from "../models.js";

// PATCH menerima sebagian kolom; hasil gabungannya divalidasi ulang memakai aturan POST.
// Default `fee` dibuang: kolom yang tidak dikirim mempertahankan nilai lama.
const fee = z.coerce.number().int().min(0);
const patchBody = z.union([
  z.strictObject({ ...lombaSchema.shape, fee }).partial().meta({ title: "Lomba" }),
  z.strictObject({ ...seminarSchema.shape, fee }).partial().meta({ title: "Seminar" }),
]);

const admin = { tags: ["Admin"], security: secured };

export const adminPaths: ZodOpenApiPathsObject = {
  "/admin/kegiatan": {
    get: {
      ...admin,
      operationId: "adminListKegiatan",
      summary: "Semua kegiatan, termasuk draf",
      requestParams: { query: adminListQuery },
      responses: { "200": ok(paged(adminKegiatanItem)), ...errors(400, 401, 403) },
    },
    post: {
      ...admin,
      operationId: "adminCreateKegiatan",
      summary: "Buat kegiatan (selalu tersimpan sebagai draf)",
      description:
        "Kolom mengikuti `jenis`. `teamSizeMax` wajib untuk lomba tim. `deadline` atau `startsAt` harus di masa depan.",
      requestBody: { required: true, content: json(kegiatanInput) },
      responses: { "201": ok(data(kegiatanRecord), "Draf dibuat"), ...errors(400, 401, 403) },
    },
  },
  "/admin/kegiatan/{id}": {
    get: {
      ...admin,
      operationId: "adminGetKegiatan",
      summary: "Detail kegiatan",
      requestParams: { path: idParam },
      responses: { "200": ok(data(adminKegiatanDetail)), ...errors(401, 403, 404) },
    },
    patch: {
      ...admin,
      operationId: "adminUpdateKegiatan",
      summary: "Ubah kegiatan",
      description: "Kirim hanya kolom yang diubah. `jenis` tidak bisa diganti.",
      requestParams: { path: idParam },
      requestBody: { required: true, content: json(patchBody) },
      responses: { "200": ok(data(kegiatanRecord)), ...errors(400, 401, 403, 404) },
    },
    delete: {
      ...admin,
      operationId: "adminDeleteKegiatan",
      summary: "Hapus kegiatan",
      description: "Ditolak bila sudah ada lobby; batalkan publikasi saja.",
      requestParams: { path: idParam },
      responses: { "204": noContent, ...errors(401, 403, 404, 409) },
    },
  },
  "/admin/kegiatan/{id}/publish": {
    post: {
      ...admin,
      operationId: "adminPublishKegiatan",
      summary: "Publikasikan atau tarik kegiatan",
      requestParams: { path: idParam },
      requestBody: { required: true, content: json(publishInput) },
      responses: { "200": ok(data(kegiatanRecord)), ...errors(400, 401, 403, 404, 409) },
    },
  },
};
