import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import { data, errors, ok, secured } from "../common.js";
import { facultyWithPrograms } from "../models.js";

export const masterPaths: ZodOpenApiPathsObject = {
  "/master/faculties": {
    get: {
      tags: ["Master"],
      operationId: "listFaculties",
      summary: "Fakultas dan prodi untuk form profil",
      description: "Dibatasi ke kampus pengguna; akun tanpa kampus melihat semua.",
      security: secured,
      responses: { "200": ok(data(z.array(facultyWithPrograms))), ...errors(401) },
    },
  },
};
