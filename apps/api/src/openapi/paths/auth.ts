import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import { errors, noContent, secured } from "../common.js";

export const authPaths: ZodOpenApiPathsObject = {
  "/auth/google": {
    get: {
      tags: ["Auth"],
      operationId: "loginGoogle",
      summary: "Mulai login Google",
      description:
        "Buka langsung di browser; tombol Try it out tidak bisa mengikuti redirect ke Google.",
      requestParams: {
        query: z.object({
          returnTo: z
            .string()
            .optional()
            .meta({ description: "Path internal tujuan setelah login, mis. `/profil`." }),
        }),
      },
      responses: { "302": { description: "Redirect ke Google" }, ...errors(429) },
    },
  },
  "/auth/google/callback": {
    get: {
      tags: ["Auth"],
      operationId: "loginGoogleCallback",
      summary: "Callback dari Google",
      description:
        "Dipanggil Google, bukan FE. Berhasil: pasang cookie sesi lalu redirect ke FE. " +
        "Gagal: redirect ke `/login?error=<kode>` dengan kode `google_denied`, `state_mismatch`, " +
        "`google_failed`, `email_unverified`, `domain_not_allowed`, `mentor_pending`, atau `account_deleted`.",
      requestParams: {
        query: z.object({
          code: z.string().optional(),
          state: z.string().optional(),
          error: z.string().optional(),
        }),
      },
      responses: { "302": { description: "Redirect ke FE" }, ...errors(429) },
    },
  },
  "/auth/logout": {
    post: {
      tags: ["Auth"],
      operationId: "logout",
      summary: "Keluar",
      security: secured,
      responses: { "204": noContent, ...errors(401) },
    },
  },
};
