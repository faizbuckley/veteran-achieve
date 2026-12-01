import { z } from "zod";
import { COOKIE_NAME } from "../lib/jwt.js";

export const securitySchemes = {
  cookieAuth: {
    type: "apiKey" as const,
    in: "cookie" as const,
    name: COOKIE_NAME,
    description: "Cookie sesi. Terpasang otomatis setelah login lewat /api/auth/google.",
  },
};

export const secured = [{ cookieAuth: [] }];

// Tanggal dikirim sebagai string ISO 8601.
export const date = z.iso.datetime();

const errorBody = z
  .strictObject({
    error: z.strictObject({
      code: z.string().meta({ example: "VALIDATION_ERROR" }),
      message: z.string(),
      fields: z
        .record(z.string(), z.string())
        .optional()
        .meta({ description: "Hanya untuk error validasi: nama kolom dan pesannya." }),
    }),
  })
  .meta({ id: "Error" });

const pageMeta = z
  .strictObject({
    page: z.int(),
    limit: z.int(),
    total: z.int(),
    totalPages: z.int(),
  })
  .meta({ id: "PageMeta" });

export const json = <T extends z.ZodType>(schema: T) => ({ "application/json": { schema } });

export const ok = (schema: z.ZodType, description = "OK") => ({
  description,
  content: json(schema),
});

export const data = <T extends z.ZodType>(schema: T) => z.strictObject({ data: schema });

export const paged = <T extends z.ZodType>(item: T) =>
  z.strictObject({ data: z.array(item), meta: pageMeta });

export const noContent = { description: "Berhasil, tanpa body" };

const errorDescriptions = {
  400: "`VALIDATION_ERROR` atau `INVALID_JSON`",
  401: "`UNAUTHORIZED`: belum login atau sesi tidak berlaku",
  403: "`FORBIDDEN`: peran atau hak tidak cukup",
  404: "`NOT_FOUND`",
  409: "`CONFLICT`: bentrok dengan keadaan data",
  429: "`RATE_LIMITED`: terlalu banyak percobaan",
};

type ErrorStatus = keyof typeof errorDescriptions;

export function errors(...statuses: ErrorStatus[]) {
  return Object.fromEntries(
    statuses.map((status) => [String(status), ok(errorBody, errorDescriptions[status])]),
  );
}

// 403 dengan kode khusus, supaya FE tahu harus mengarahkan ke mana.
export const forbiddenAs = (description: string) => ({ "403": ok(errorBody, description) });

export const idParam = z.object({ id: z.string() });
export const idUserParam = z.object({ id: z.string(), userId: z.string() });
