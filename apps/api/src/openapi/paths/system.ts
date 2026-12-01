import { z } from "zod";
import type { ZodOpenApiPathsObject } from "zod-openapi";
import { ok } from "../common.js";

export const systemPaths: ZodOpenApiPathsObject = {
  "/health": {
    // Satu-satunya endpoint di luar /api.
    servers: [{ url: "/" }],
    get: {
      tags: ["Sistem"],
      operationId: "health",
      summary: "Cek server hidup",
      responses: { "200": ok(z.strictObject({ ok: z.boolean() })) },
    },
  },
};
