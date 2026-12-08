# Pengajuan lomba (Submit a competition) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publik bisa mengajukan lomba tanpa akun (FR-78). Admin menyetujui atau menolak. Lomba yang disetujui tayang sebagai `Kegiatan` dengan cabang (FR-79).

**Architecture:** Pengajuan disimpan di tabel `CompetitionSubmission` (pola FR-23 mentor). Saat disetujui, data disalin ke `Kegiatan` dan `KegiatanTrack` dalam satu transaksi. Captcha dan email memakai adaptor kecil yang bisa diganti di tes.

**Tech Stack:** Express 5, TypeScript, Prisma 6 (PostgreSQL), Zod v4, multer (memory storage), node:test + tsx.

**Spec:** [docs/superpowers/specs/2026-12-08-pengajuan-lomba-design.md](../specs/2026-12-08-pengajuan-lomba-design.md)

## Global Constraints

- Keputusan yang disetujui: captcha Cloudflare Turnstile, email Resend, format/wilayah/deadline/tautan pendaftaran per cabang (`KegiatanTrack`).
- Batas: 3 pengajuan per email kerja per 24 jam; 10 per IP per jam (`rateLimit(10, 60 * 60_000)`); konfirmasi email berlaku 24 jam.
- Poster JPG/PNG, maksimal 2 MB, jenis dicek dari isi (`sniffKind`).
- Semua pesan error ke pengguna dalam Bahasa Indonesia.
- Tes tidak boleh memanggil jaringan. Captcha dan email memakai adaptor yang bisa diganti.
- Commit hanya setelah persetujuan pengguna.

## Review Focus

1. Token captcha yang sama dipakai dua kali → ditolak (token dipakai sekali; Turnstile menolak pemakaian ulang).
2. Email dengan huruf besar atau spasi (`Budi@Kantor.co.id `) → dinormalkan, batas 3 per hari tetap berlaku untuk email yang sama.
3. Dua admin menyetujui pengajuan yang sama bersamaan → hanya satu yang berhasil, yang lain 409.
4. Poster berekstensi `.png` tetapi isinya bukan PNG/JPG → ditolak 400 di kolom `poster`.
5. Cabang dengan nama sama dalam satu pengajuan, atau `minMembers` lebih besar dari `maxMembers` → 400 dengan kolom yang salah, tidak 500.

Setiap baris di atas punya tes di Task 8.

---

### Task 1: Skema dan migrasi

**Files:**
- Modify: `apps/api/prisma/schema.prisma` (model `Kegiatan`, `KegiatanTrack`; tambah `CompetitionSubmission`, `SubmissionTrack`, `SubmissionFile`, enum `SubmissionStatus`)
- Modify: `apps/api/prisma/migrations/20261212120000_lomba_cabang/migration.sql` (tambah kolom cabang; migrasi ini belum pernah diterapkan ke neondb)
- Create: `apps/api/prisma/migrations/<timestamp>_pengajuan_lomba/migration.sql` (hanya tabel baru dan `Kegiatan.submissionId`)

**Interfaces:**
- Produces: `prisma.competitionSubmission`, `prisma.submissionTrack`, `prisma.submissionFile`, `SubmissionStatus` (`MENUNGGU_KONFIRMASI_EMAIL | MENUNGGU | DISETUJUI | DITOLAK`), `Kegiatan.submissionId String? @unique`, `KegiatanTrack.requirements String?`, `deadline DateTime?`, `mode Mode?`, `region Region?`, `registerUrl String?`.

- [ ] **Step 1: Tambah kolom cabang ke migrasi lomba_cabang.** Di `migration.sql`, tambahkan ke `CREATE TABLE "KegiatanTrack"` lima kolom nullable (`requirements`, `deadline`, `mode`, `region`, `registerUrl`), lalu ubah backfill agar `mode`, `region`, `deadline`, dan `registerUrl` ikut disalin dari `Kegiatan`.
- [ ] **Step 2: Jalankan `npx prisma validate`.** Harus lulus.
- [ ] **Step 3: Tulis model baru di `schema.prisma`.** Kolom mengikuti desain. `CompetitionSubmission` punya relasi ke `SubmissionTrack` (cascade) dan `SubmissionFile` (cascade), serta relasi balik `kegiatan Kegiatan? @relation(fields: [kegiatanId], references: [id])`.
- [ ] **Step 4: Buat migrasi baru** dengan `npx prisma migrate dev --create-only --name pengajuan_lomba`, lalu periksa SQL-nya. Tambahkan backfill bila perlu.
- [ ] **Step 5: Jalankan `npx prisma generate` dan `npx tsc --noEmit`.** Harus lulus.
- [ ] **Step 6: Jalankan `npm test` dengan `TEST_DATABASE_URL` ke Docker.** Tes lama (309) harus tetap lulus.
- [ ] **Step 7: Jangan commit dulu.** Tunggu persetujuan (lihat catatan di bagian Keputusan di bawah).

### Task 2: Adaptor captcha dan email

**Files:**
- Modify: `apps/api/src/lib/env.ts` (tambah `TURNSTILE_SECRET_KEY` default `""`, `RESEND_API_KEY` default `""`, `MAIL_FROM` default `"Veteran Achieve <noreply@example.com>"`)
- Create: `apps/api/src/lib/captcha.ts`
- Create: `apps/api/src/lib/mail.ts`

**Interfaces:**
- Produces: `verifyCaptcha(token: string, ip: string | undefined): Promise<boolean>`; `setCaptchaVerifier(fn | null)` untuk tes; `sendMail(input: { to: string; subject: string; text: string }): Promise<void>`; `sentMail(): MailRecord[]` dan `clearSentMail()` untuk tes.
- Behavior: `verifyCaptcha` memanggil `https://challenges.cloudflare.com/turnstile/v0/siteverify` dengan `secret`, `response`, `remoteip`. Bila `TURNSTILE_SECRET_KEY` kosong, `verifyCaptcha` mengembalikan `false` kecuali sedang di bawah `setCaptchaVerifier`. `sendMail` memanggil Resend bila `RESEND_API_KEY` ada; bila tidak, menyimpan pesan di memori dan mencetaknya ke log.

- [ ] **Step 1: Tulis tes unit untuk `sendMail` tanpa kunci** (pesan masuk `sentMail()`), lalu jalankan dan lihat gagal.
- [ ] **Step 2: Implementasikan `mail.ts`** sampai tes lulus.
- [ ] **Step 3: Tulis tes untuk `verifyCaptcha` dengan verifier palsu** (token kosong → `false`), lalu implementasikan `captcha.ts`.
- [ ] **Step 4: Jalankan `npx tsc --noEmit`.** Harus lulus.

### Task 3: Skema input pengajuan

**Files:**
- Create: `apps/api/src/schemas/submission.ts`
- Test: `apps/api/test/submission-schema.test.ts`

**Interfaces:**
- Produces: `submissionInput` (Zod v4 `z.strictObject`) dengan kolom identitas (`firstName`, `lastName`, `company`, `organization?`, `workEmail`, `phone`), kolom lomba (`title`, `organizer`, `tingkat`, `description`, `timeline`, `instagramUrl?`), dan `tracks` (array 1 sampai 10 item). Setiap item `trackInput` memuat `name`, `category?`, `description`, `requirements`, `minMembers`, `maxMembers`, `slotTim?`, `fee`, `prizePool?`, `mode`, `region?`, `deadline`, `registerUrl`, `guidebookUrl?`.
- Produces: `type SubmissionInput = z.infer<typeof submissionInput>`; `normalizeEmail(email: string): string` (trim dan huruf kecil).
- Aturan: `workEmail` ditolak bila domainnya termasuk daftar email gratis (gmail.com, yahoo.com, hotmail.com, outlook.com, icloud.com). `minMembers` ≤ `maxMembers`. Nama cabang unik dalam satu pengajuan. Kolom yang sama dengan FR-45 memakai batas yang sama (`requirements` maksimal 2000, `timeline` maksimal 10 baris).

- [ ] **Step 1: Tulis tes** untuk email gratis ditolak, email dengan huruf besar dinormalkan, cabang kosong ditolak, `minMembers` > `maxMembers` ditolak dengan kolom yang benar, dan nama cabang ganda ditolak.
- [ ] **Step 2: Jalankan tes dan lihat gagal.**
- [ ] **Step 3: Implementasikan `schemas/submission.ts`** sampai tes lulus.

### Task 4: Pengajuan publik

**Files:**
- Create: `apps/api/src/services/submission.ts` (fungsi `createSubmission`)
- Create: `apps/api/src/routes/submission.ts` (router publik, dipasang di `routes/index.ts` sebagai `/submissions`)
- Test: `apps/api/test/submission-create.test.ts`

**Interfaces:**
- Consumes: `submissionInput`, `normalizeEmail` (Task 3); `verifyCaptcha` (Task 2); `sniffKind`, `MAX_PHOTO_BYTES`, `MIME` dari `lib/uploads.ts`; `sendMail` (Task 2); `rateLimit` dari `middleware/rateLimit.ts`.
- Produces: `POST /submissions` (multipart: field `data` berisi JSON string, `poster` file, `captchaToken` string). `201` `{ data: { id, status: "MENUNGGU_KONFIRMASI_EMAIL" } }`. Mengirim email konfirmasi berisi tautan `${WEB_ORIGIN}/submit/konfirmasi/<token>`.
- Urutan pemeriksaan: rate limit IP → captcha → parse JSON dan schema → poster (`sniffKind`, ukuran) → batas per email (hitung pengajuan `workEmail` yang dibuat dalam 24 jam, harus < 3) → simpan.

- [ ] **Step 1: Tulis tes**: captcha tidak sah → 400; JSON rusak → 400 dengan kolom `data`; poster `.png` berisi teks → 400 dengan kolom `poster`; ke-4 pada email yang sama dalam sehari → 429; sukses → 201 dan email tercatat di `sentMail()`.
- [ ] **Step 2: Jalankan tes dan lihat gagal.**
- [ ] **Step 3: Implementasikan service dan route** sampai tes lulus. Status awal `MENUNGGU_KONFIRMASI_EMAIL`, token konfirmasi acak 32 byte disimpan sebagai SHA-256, `emailTokenExpiresAt = now + 24 jam`.

### Task 5: Konfirmasi dan ajukan ulang

**Files:**
- Modify: `apps/api/src/services/submission.ts` (fungsi `confirmSubmission`, `getResubmitDraft`, `resubmit`)
- Modify: `apps/api/src/routes/submission.ts`
- Test: `apps/api/test/submission-confirm.test.ts`

**Interfaces:**
- Produces: `GET /submissions/confirm/:token` → `200` (idempoten bila sudah dikonfirmasi), `410` bila token kedaluwarsa, `404` bila token tidak dikenal. `GET /submissions/resubmit/:token` → `200` berisi data lama tanpa poster. `POST /submissions/resubmit/:token` → `201`, membuat pengajuan baru dengan status `MENUNGGU_KONFIRMASI_EMAIL`.
- Catatan: token ajukan ulang disimpan sebagai hash di `resubmitTokenHash` dan berlaku 30 hari. Poster lama disalin ke `SubmissionFile` yang baru bila pengguna tidak mengunggah poster baru.

- [ ] **Step 1: Tulis tes**: konfirmasi mengubah status ke `MENUNGGU`; konfirmasi kedua tidak mengubah apa pun; token kedaluwarsa → 410; token salah → 404; ajukan ulang membuat pengajuan baru dan pengajuan lama tetap ada.
- [ ] **Step 2: Jalankan tes dan lihat gagal.**
- [ ] **Step 3: Implementasikan** sampai tes lulus.

### Task 6: Tinjauan admin

**Files:**
- Create: `apps/api/src/routes/adminSubmission.ts` (dipasang sebagai `/admin/submissions` di `routes/index.ts`, dengan `requireAuth, requireRole("ADMIN")`)
- Modify: `apps/api/src/services/submission.ts` (fungsi `listSubmissions`, `getSubmission`, `approveSubmission`, `rejectSubmission`, `findSimilar`)
- Test: `apps/api/test/submission-review.test.ts`

**Interfaces:**
- Produces: `GET /admin/submissions` (filter `status`, `q`, berhalaman). `GET /admin/submissions/:id` memuat `tracks`, `similar` (lomba dengan judul sama setelah normalisasi, atau `registerUrl` sama). `POST /admin/submissions/:id/approve` → `200` `{ data: { kegiatanId } }`. `POST /admin/submissions/:id/reject` dengan `{ reason }` 3-200 karakter → `200`.
- Approve, dalam satu transaksi:
  1. Kunci baris dengan `UPDATE ... WHERE id = ? AND status = 'MENUNGGU' RETURNING` (kalau tidak ada baris, 409).
  2. Susun `Kegiatan` dengan `jenis: "LOMBA"`, `published: true`, `createdById` = admin, `submissionId` = id, `posterUrl = /kegiatan/<id>/poster`, `mode`, `region`, `deadline`, `registerUrl`, `requirements`, `tipePeserta` dan `teamSizeMin/Max` dari cabang (ringkasan). `visibleUntil` = deadline terbesar dari cabang.
  3. Buat `KegiatanTrack` dari `SubmissionTrack`.
  4. Validasi memakai `lombaSchema` (FR-45). Error validasi dikembalikan sebagai 409 dengan daftar kolom.
  5. Kirim email persetujuan berisi tautan lomba.
- Reject: status `DITOLAK`, `rejectReason`, `reviewedById`, `reviewedAt`, buat `resubmitTokenHash`, kirim email penolakan berisi tautan ajukan ulang.

- [ ] **Step 1: Tulis tes**: daftar dan filter status; detail memuat `similar`; approve membuat `Kegiatan` published dengan `submissionId` dan cabang yang sama jumlahnya; approve dua kali → 409; dua approve bersamaan → hanya satu sukses; pengajuan yang belum dikonfirmasi tidak bisa disetujui (409); reject tanpa alasan → 400; reject mengirim tautan ajukan ulang.
- [ ] **Step 2: Jalankan tes dan lihat gagal.**
- [ ] **Step 3: Implementasikan** sampai tes lulus.

### Task 7: Poster publik

**Files:**
- Modify: `apps/api/src/routes/kegiatan.ts` (tambah `GET /:id/poster`)
- Modify: `apps/api/src/services/submission.ts` (fungsi `getPublicPoster`)
- Test: `apps/api/test/submission-poster.test.ts`

**Interfaces:**
- Produces: `GET /kegiatan/:id/poster` → `200` dengan `Content-Type` dari `mime` dan body berkas. `404` bila lomba tidak tayang atau tidak punya `submissionId`.

- [ ] **Step 1: Tulis tes**: poster lomba yang tayang bisa dibaca; lomba yang belum tayang → 404; lomba buatan admin tanpa `submissionId` → 404.
- [ ] **Step 2: Jalankan tes dan lihat gagal.**
- [ ] **Step 3: Implementasikan** sampai tes lulus.

### Task 8: Dokumentasi, tes penuh, dan verifikasi

**Files:**
- Modify: `docs/api.md` (tabel endpoint publik dan admin pengajuan, serta env baru)
- Modify: `apps/api/.env.example` (tambah `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `MAIL_FROM`)

**Interfaces:** tidak ada.

- [ ] **Step 1: Tulis tes untuk setiap baris di Review Focus** bila belum tercakup di task sebelumnya.
- [ ] **Step 2: Jalankan `npx tsc --noEmit`.** Harus lulus.
- [ ] **Step 3: Jalankan `npm test` dengan `TEST_DATABASE_URL` ke Docker.** Semua tes lulus.
- [ ] **Step 4: Perbarui `docs/api.md` dan `.env.example`.**
- [ ] **Step 5: Minta persetujuan untuk commit dan migrasi ke neondb.** Jangan terapkan migrasi ke neondb tanpa persetujuan eksplisit.

## Keputusan yang masih terbuka

- **Diff cabang belum di-commit.** Pengajuan lomba ikut mengubah migrasi `lomba_cabang` dan `schema.prisma`. Sebelum Task 1, cabang di-commit dulu (atau pengajuan dikerjakan di branch yang sama dengan persetujuan pengguna).
- **Ringkasan di `Kegiatan`.** Desain menyebut `Kegiatan.mode`, `region`, dan `deadline` tidak lagi dipakai. Rencana ini menyimpannya sebagai ringkasan dari cabang, supaya form FR-45 dan tesnya tidak ikut berubah. Pengguna perlu menyetujui ini, atau meminta penghapusan kolom di tahap terpisah.
- **Email gratis.** Daftar domain email gratis di Task 3 adalah keputusan saya, bukan dari PRD.
