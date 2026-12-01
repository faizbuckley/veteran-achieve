import type { ZodOpenApiPathsObject } from "zod-openapi";
import { userSearchQuery } from "../../schemas/profile.js";
import { data, errors, idParam, ok, paged, secured } from "../common.js";
import { publicProfile, userSearchItem } from "../models.js";

export const userPaths: ZodOpenApiPathsObject = {
  "/users": {
    get: {
      tags: ["Users"],
      operationId: "searchUsers",
      summary: "Cari orang untuk diundang ke lobby",
      description: "Hanya peserta dengan role utama terisi; diri sendiri tidak ikut. `q` mencari nama.",
      security: secured,
      requestParams: { query: userSearchQuery },
      responses: { "200": ok(paged(userSearchItem)), ...errors(400, 401) },
    },
  },
  "/users/{id}": {
    get: {
      tags: ["Users"],
      operationId: "getPublicProfile",
      summary: "Profil publik (tanpa email)",
      security: secured,
      requestParams: { path: idParam },
      responses: { "200": ok(data(publicProfile)), ...errors(401, 404) },
    },
  },
};
