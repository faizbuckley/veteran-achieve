import { Router } from "express";
import { authRouter } from "./auth.js";
import { meRouter } from "./me.js";
import { categoryRouter, kegiatanRouter } from "./kegiatan.js";
import { adminKegiatanRouter } from "./adminKegiatan.js";
import { userRouter } from "./users.js";
import { masterRouter } from "./master.js";
import { lobbyRouter } from "./lobbies.js";

// Daftar ini juga dibaca test dokumentasi OpenAPI: pasang router baru di sini.
export const mounts: [prefix: string, router: Router][] = [
  ["/auth", authRouter],
  ["/me", meRouter],
  ["/users", userRouter],
  ["/master", masterRouter],
  ["/lobbies", lobbyRouter],
  ["/kegiatan", kegiatanRouter],
  ["/categories", categoryRouter],
  ["/admin/kegiatan", adminKegiatanRouter],
];

export const apiRouter = Router();
for (const [prefix, router] of mounts) apiRouter.use(prefix, router);
