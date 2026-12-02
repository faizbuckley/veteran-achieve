// Unggahan berkas pendaftaran mentor. Disimpan di disk lokal (demo), dengan nama acak.
// Berkas tidak dilayani publik: hanya admin yang mengunduh lewat route admin.
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { badRequest } from "./errors.js";

export const UPLOAD_DIR = path.resolve("uploads");
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export type FileKind = "pdf" | "png" | "jpg";

// Jenis berkas dari isinya (tanda awal), bukan dari nama atau tipe yang dikirim klien.
export function sniffKind(buf: Buffer): FileKind | null {
  if (buf.subarray(0, 4).toString("latin1") === "%PDF") return "pdf";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 3, fields: 40 },
}).fields([
  { name: "photo", maxCount: 1 },
  { name: "cv", maxCount: 1 },
  { name: "proof", maxCount: 1 },
]);

// Error unggahan dijawab 400 dengan kunci berkas, seperti error validasi lain.
export function uploadMiddleware(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const field = err.field ?? "berkas";
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File lebih dari 5 MB. Kompres dulu."
          : "Berkas ini tidak dikenal.";
      return next(badRequest("Berkas tidak valid", { [field]: message }));
    }
    next(err);
  });
}

// Simpan berkas dengan nama acak; kembalikan kunci relatif terhadap UPLOAD_DIR.
export async function storeFile(dir: string, file: Express.Multer.File): Promise<string> {
  const ext = sniffKind(file.buffer);
  if (!ext) throw new Error("jenis berkas tidak dikenali");
  const key = `${dir}/${randomBytes(16).toString("hex")}.${ext}`;
  const abs = path.join(UPLOAD_DIR, key);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, file.buffer);
  return key;
}

export const absoluteKey = (key: string) => path.join(UPLOAD_DIR, key);
