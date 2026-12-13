import { type Request, type Response, Router } from "express";
import { requireAuth, requireStudent } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
  browseQuery, createLobbyInput, inviteInput, joinInput, joinRequestInput, kickInput, lobbyUpdateInput, readyInput, rejectInput,
} from "../schemas/lobby.js";
import { expireLobbies, expireRequests } from "../services/lobby-core.js";
import * as lobby from "../services/lobby.js";
import { browseLobbies, lobbyDetail, previewByCode } from "../services/lobby-view.js";
import { reportForm } from "../schemas/reports.js";
import { messageInput, messagesQuery } from "../schemas/lobby.js";
import { listMessages, postMessage } from "../services/chat.js";
import { submitReport } from "../services/reports.js";
import { sniffKind, MIME, uploadFileMiddleware } from "../lib/uploads.js";
import { badRequest, zodFields } from "../lib/errors.js";
import { z } from "zod";

export const lobbyRouter = Router();

lobbyRouter.use(async (_req, _res, next) => {
  await expireLobbies();
  await expireRequests();
  next();
});

// Publik; dibatasi supaya kode tidak bisa ditebak beruntun.
lobbyRouter.get("/by-code/:code", rateLimit(30), async (req, res) => {
  res.json({ data: await previewByCode(String(req.params.code)) });
});

lobbyRouter.use(requireAuth, requireStudent);

// Semua aksi membalas keadaan lobby terbaru supaya FE tidak perlu memanggil lagi.
async function reply(req: Request, res: Response, lobbyId: string, status = 200) {
  res.status(status).json({ data: await lobbyDetail(lobbyId, req.user!.id) });
}

const param = (req: Request, name: string) => String(req.params[name]);

lobbyRouter.get("/", async (req, res) => {
  res.json(await browseLobbies(browseQuery.parse(req.query)));
});

lobbyRouter.post("/", async (req, res) => {
  const id = await lobby.createLobby(req.user!.id, createLobbyInput.parse(req.body));
  await reply(req, res, id, 201);
});

lobbyRouter.get("/:id", async (req, res) => {
  // Browser boleh menyimpan, tetapi harus cek ETag setiap kali (polling, FR-20).
  res.set("Cache-Control", "private, no-cache");
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/join-requests", async (req, res) => {
  const { role, note } = joinRequestInput.parse(req.body);
  await lobby.requestJoin(param(req, "id"), req.user!.id, role, note);
  await reply(req, res, param(req, "id"), 201);
});

lobbyRouter.post("/:id/join-requests/:userId/accept", async (req, res) => {
  await lobby.acceptRequest(param(req, "id"), req.user!.id, param(req, "userId"));
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/join-requests/:userId/reject", async (req, res) => {
  const { reason } = rejectInput.parse(req.body);
  await lobby.rejectRequest(param(req, "id"), req.user!.id, param(req, "userId"), reason);
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/invites", async (req, res) => {
  const { userId, role } = inviteInput.parse(req.body);
  await lobby.invite(param(req, "id"), req.user!.id, userId, role);
  await reply(req, res, param(req, "id"), 201);
});

lobbyRouter.post("/:id/invites/accept", async (req, res) => {
  await lobby.acceptInvite(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/invites/reject", async (req, res) => {
  await lobby.rejectInvite(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/invite-code/regenerate", async (req, res) => {
  await lobby.regenerateInviteCode(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/leave", async (req, res) => {
  await lobby.leave(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});

lobbyRouter.post("/:id/kick/:userId", async (req, res) => {
  await lobby.kick(param(req, "id"), req.user!.id, param(req, "userId"), kickInput.parse(req.body ?? {}));
  await reply(req, res, param(req, "id"));
});

// FR-93: edit lobby oleh host. PATCH untuk API, POST /edit untuk FE (lobbyAction memakai POST).
async function edit(req: Request, res: Response) {
  await lobby.updateLobby(param(req, "id"), req.user!.id, lobbyUpdateInput.parse(req.body ?? {}));
  await reply(req, res, param(req, "id"));
}
lobbyRouter.patch("/:id", edit);
lobbyRouter.post("/:id/edit", edit);

lobbyRouter.post("/:id/ready", async (req, res) => {
  const { ready } = readyInput.parse(req.body ?? {});
  await lobby.setReady(param(req, "id"), req.user!.id, ready);
  await reply(req, res, param(req, "id"));
});

// FR-51: tautan undangan langsung memasukkan pengguna selama slot masih kosong.
lobbyRouter.post("/by-code/:code/join", async (req, res) => {
  const { role } = joinInput.parse(req.body);
  const id = await lobby.joinByCode(String(req.params.code), req.user!.id, role);
  await reply(req, res, id, 201);
});

// FR-18: host mengunci tim saat semua anggota sudah Siap.
lobbyRouter.post("/:id/lock", async (req, res) => {
  await lobby.lock(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});

// FR-60 sampai FR-62: lapor pendaftaran, lolos tahap, atau hasil akhir.
lobbyRouter.post("/:id/reports", uploadFileMiddleware, async (req, res) => {
  const parsed = reportForm.safeParse(req.body ?? {});
  const errors: Record<string, string> = parsed.success ? {} : zodFields(parsed.error);
  const file = req.file;
  if (file && !sniffKind(file.buffer)) errors.file = "Format harus PDF, JPG, atau PNG.";
  if (parsed.success && !errors.file) {
    if (parsed.data.kind === "REGISTERED" && !file) errors.file = "Unggah bukti pendaftaran (PDF, JPG, atau PNG).";
    if (parsed.data.kind === "RESULT" && !file) errors.file = "Unggah sertifikat (PDF, JPG, atau PNG).";
  }
  if (Object.keys(errors).length > 0 || !parsed.success) throw badRequest("Input tidak valid", errors);

  const kind = sniffKind(file?.buffer ?? Buffer.alloc(0));
  const created = await submitReport(
    param(req, "id"),
    req.user!.id,
    { kind: parsed.data.kind, stageName: parsed.data.stageName, rank: parsed.data.rank },
    file && kind ? { buffer: file.buffer, mime: MIME[kind], size: file.size } : undefined,
  );
  res.status(201).json({ data: created });
});

// FR-58: keputusan H-1 untuk tim yang belum terkunci.
lobbyRouter.post("/:id/decision", async (req, res) => {
  const { choice } = z.object({ choice: z.enum(["LANJUT", "BUBAR"]) }).parse(req.body ?? {});
  const id = await lobby.decideLobby(param(req, "id"), req.user!.id, choice);
  await reply(req, res, id);
});

lobbyRouter.get("/:id/messages", async (req, res) => {
  const { after } = messagesQuery.parse(req.query);
  res.json(await listMessages(param(req, "id"), req.user!.id, after));
});

lobbyRouter.post("/:id/messages", async (req, res) => {
  const { body } = messageInput.parse(req.body ?? {});
  res.status(201).json({ data: await postMessage(param(req, "id"), req.user!.id, body) });
});

lobbyRouter.post("/:id/disband", async (req, res) => {
  await lobby.disbandByHost(param(req, "id"), req.user!.id);
  await reply(req, res, param(req, "id"));
});
