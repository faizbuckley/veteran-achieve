// Unggahan berkas pendaftaran mentor. Berkas disimpan di Postgres (tabel MentorFile),
// jadi tetap ada walau server di-deploy ulang. Hanya admin yang bisa mengunduhnya.
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { badRequest } from "./errors.js";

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

// Satu berkas di field "file", untuk laporan tim (bukti pendaftaran atau sertifikat).
const single = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 20 },
}).single("file");

export function uploadFileMiddleware(req: Request, res: Response, next: NextFunction) {
  single(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return next(badRequest("Berkas tidak valid", { file: "File lebih dari 5 MB. Kompres dulu." }));
    }
    next(err);
  });
}

// Poster pengajuan lomba (FR-78): satu berkas di field "poster", maksimal 2 MB.
const posterMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 20 },
}).fields([{ name: "poster", maxCount: 1 }]);

export function posterUploadMiddleware(req: Request, res: Response, next: NextFunction) {
  posterMulter(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE" ? "File lebih dari 2 MB. Kompres dulu." : "Berkas ini tidak dikenal.";
      return next(badRequest("Berkas tidak valid", { poster: message }));
    }
    next(err);
  });
}

export const MIME: Record<FileKind, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
};
