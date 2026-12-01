import { createDocument } from "zod-openapi";
import { securitySchemes } from "./common.js";
import { adminPaths } from "./paths/admin.js";
import { authPaths } from "./paths/auth.js";
import { kegiatanPaths } from "./paths/kegiatan.js";
import { lobbyPaths } from "./paths/lobbies.js";
import { masterPaths } from "./paths/master.js";
import { mePaths } from "./paths/me.js";
import { systemPaths } from "./paths/system.js";
import { userPaths } from "./paths/users.js";

const description = `
**Cara mencoba endpoint yang butuh login:** buka [/api/auth/google](/api/auth/google) di browser ini,
login, lalu kembali ke halaman ini. Cookie sesi terkirim otomatis oleh "Try it out".

"Try it out" memakai data asli di server ini, termasuk aksi hapus.

Sukses: \`{ "data": ... }\`; daftar berhalaman menambah \`meta\`. Error:
\`{ "error": { "code", "message", "fields" } }\`. Semua endpoint bisa membalas \`500 INTERNAL_ERROR\`.
`;

export const openApiDocument = createDocument(
  {
    openapi: "3.1.0",
    info: { title: "Veteran Achieve API", version: "0.3.0", description },
    servers: [{ url: "/api" }],
    tags: [
      { name: "Auth" },
      { name: "Me" },
      { name: "Users" },
      { name: "Master" },
      { name: "Kegiatan" },
      { name: "Lobby" },
      { name: "Admin", description: "Khusus peran ADMIN" },
      { name: "Sistem" },
    ],
    components: { securitySchemes },
    paths: {
      ...authPaths,
      ...mePaths,
      ...userPaths,
      ...masterPaths,
      ...kegiatanPaths,
      ...lobbyPaths,
      ...adminPaths,
      ...systemPaths,
    },
  },
  {
    override: ({ jsonSchema, zodSchema }) => {
      // Library sudah menjadikan Date sebagai string; tambahkan formatnya.
      if (zodSchema._zod.def.type === "date") jsonSchema.format = "date-time";
      // Buang regex dan batas angka bawaan Zod yang hanya memenuhi halaman docs.
      if (jsonSchema.format === "date-time") delete jsonSchema.pattern;
      if (jsonSchema.maximum === Number.MAX_SAFE_INTEGER) delete jsonSchema.maximum;
      if (jsonSchema.minimum === Number.MIN_SAFE_INTEGER) delete jsonSchema.minimum;
    },
  },
);
