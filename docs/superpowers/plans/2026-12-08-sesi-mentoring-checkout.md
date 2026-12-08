# Checkout Sesi Mentoring Implementation Plan

> **For agentic workers:** Dikerjakan inline di sesi ini (executing-plans). Langkah memakai checkbox (`- [ ]`).

**Goal:** Pembelian Sesi Mentoring membuat transaksi pembayaran, paket aktif hanya dari webhook Berhasil, dan kupon Champion dipakai saat checkout.

**Architecture:** `Transaction` ditautkan ke `Mentoring` lewat `mentoringId`. Webhook yang ada mendapat cabang baru. Kupon dipesan saat checkout (`MentoringCoupon.usedByTransactionId`) dan dilepas bila transaksi gagal atau kedaluwarsa.

**Tech Stack:** Express, TypeScript, Prisma, PostgreSQL, node:test (tsx).

**Spec:** `docs/superpowers/specs/2026-12-08-sesi-mentoring-checkout-design.md`

## Global Constraints

- Harga tier tetap: BUDDY 60.000, ACE 80.000, VETERAN 110.000 (`TIER_PRICE`, jangan diubah).
- Kupon Champion = 50.000 (`CHAMPION_COUPON_AMOUNT`), berlaku 30 hari.
- Batas aktif: satu Sesi Mentoring `PENDING_PAYMENT` atau `ACTIVE` per pembeli (FR-82).
- Pembayaran dianggap sukses hanya dari webhook (`settlement` atau `capture`), dengan tanda tangan valid.
- Tes hanya memakai `TEST_DATABASE_URL` Postgres lokal, bukan `DATABASE_URL` di `.env` (itu Neon).
- Migrasi tidak dijalankan ke `neondb` dalam pekerjaan ini.

## Review Focus

1. Dua checkout bersamaan dari pembeli yang sama: hanya satu yang lolos (sudah dijaga kunci `FOR NO KEY UPDATE`, tes tetap perlu).
2. Kupon yang sama dipakai dua transaksi: harus ditolak untuk transaksi kedua.
3. Webhook ganda (gateway mengirim ulang): tidak mengaktifkan atau melepas apa pun dua kali.
4. Pembeli yang tidak membayar: pembeliannya dibatalkan setelah 24 jam, sehingga akun tidak terkunci.
5. Webhook untuk transaksi paket (Captain, Champion) tidak berubah perilakunya.

## Task 1: Schema dan migrasi

**Files:**
- Modify: `apps/api/prisma/schema.prisma` (model `Transaction`, `MentoringCoupon`, `Mentoring`, enum `MentoringStatus`)
- Create: `apps/api/prisma/migrations/20261211120000_sesi_mentoring_checkout/migration.sql`

**Interfaces:**
- Produces: `Transaction.planId String?`, `Transaction.mentoringId String? @unique` (relasi `mentoring`), `Transaction.discount Int @default(0)`, `Transaction.usedCoupon MentoringCoupon? @relation("CouponUsedBy")`, `MentoringCoupon.usedByTransactionId String? @unique`, `MentoringCoupon.usedByTransaction Transaction? @relation("CouponUsedBy", ...)`, enum `MentoringStatus` ditambah `DIBATALKAN`. Relasi `sourceTransaction` dan `coupon` diberi nama `"CouponSource"`.

- [ ] **Step 1: Salin schema lama untuk diff**

Run: `cp apps/api/prisma/schema.prisma apps/api/prisma/schema.before.prisma`
Expected: berkas salinan ada.

- [ ] **Step 2: Ubah schema**

Terapkan perubahan di bagian "Interfaces" di atas. Relasi `Transaction.plan` menjadi opsional (`Plan?`).

- [ ] **Step 3: Validasi dan generate**

Run: `cd apps/api && npx prisma validate && npx prisma generate`
Expected: `The schema at prisma/schema.prisma is valid` dan Prisma Client ter-generate.

- [ ] **Step 4: Buat SQL migrasi dari diff**

Run: `cd apps/api && npx prisma migrate diff --from-schema-datamodel prisma/schema.before.prisma --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/20261211120000_sesi_mentoring_checkout/migration.sql`
Expected: berkas SQL berisi `ALTER TYPE "MentoringStatus" ADD VALUE 'DIBATALKAN'`, `ALTER TABLE "Transaction" ALTER COLUMN "planId" DROP NOT NULL`, dan kolom baru. Tinjau isinya secara manual.

- [ ] **Step 5: Hapus salinan schema lama**

Run: `rm apps/api/prisma/schema.before.prisma`

- [ ] **Step 6: Commit**

```bash
git add apps/api/prisma/schema.prisma apps/api/prisma/migrations/20261211120000_sesi_mentoring_checkout
git commit -m "feat(api): tautkan transaksi ke Sesi Mentoring dan pesan kupon"
```

## Task 2: Checkout di `purchase`

**Files:**
- Modify: `apps/api/src/services/mentoring.ts` (fungsi `purchase`)
- Test: `apps/api/test/sesi-mentoring-checkout.test.ts` (baru)

**Interfaces:**
- Consumes: Prisma Client dari Task 1.
- Produces: `purchase(buyerId, input)` mengembalikan `{ id, status, price, tier, orderId, paymentUrl, discount, amount }`. Helper `pickCoupon(tx, buyerId, now)` dan `amountAfterCoupon(price, couponAmount)` di `services/mentoring.ts`.

- [ ] **Step 1: Tulis tes gagal**

Di `sesi-mentoring-checkout.test.ts`:
- `POST /mentorings` mengembalikan `orderId` berawalan `VA-` dan `paymentUrl` berawalan `/pembayaran/simulasi?order=`.
- Transaksi tersimpan dengan `mentoringId` sama dengan id paket, `amount` = harga tier, `discount` = 0 (tanpa kupon).
- Dengan kupon Champion aktif (dibuat langsung di DB), `discount` = 50.000 dan `amount` = harga − 50.000, serta `usedByTransactionId` kupon = id transaksi.
- Pembeli dengan paket aktif kedua kali mendapat 409.

- [ ] **Step 2: Jalankan tes, pastikan gagal**

Run: `cd apps/api && TEST_DATABASE_URL=postgresql://postgres:devpass@localhost:5433/veteran_achieve_test npm test -- test/sesi-mentoring-checkout.test.ts`
Expected: FAIL (field baru belum ada).

- [ ] **Step 3: Implementasi di `purchase`**

Di dalam `prisma.$transaction` yang sudah ada, setelah cek mentor dan kuota: pilih kupon lewat `pickCoupon`, hitung `discount` dengan `amountAfterCoupon` (= min(kupon, harga − 1)), buat `Mentoring` seperti sekarang, lalu `Transaction` dengan `orderId` `VA-<randomUUID>`, `mentoringId`, `amount`, `discount`, `paymentUrl`. Jika kupon dipilih, update kupon dengan `usedByTransactionId`. Kembalikan field respons yang ditambahkan.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Run: perintah yang sama dengan Step 2.
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/services/mentoring.ts apps/api/test/sesi-mentoring-checkout.test.ts
git commit -m "feat(api): checkout Sesi Mentoring dengan transaksi dan kupon Champion"
```

## Task 3: Cabang webhook untuk Mentoring

**Files:**
- Modify: `apps/api/src/services/membership.ts` (fungsi `processWebhook`)
- Test: `apps/api/test/sesi-mentoring-checkout.test.ts` (tambah blok)

**Interfaces:**
- Consumes: `Transaction.mentoringId`, `MentoringCoupon.usedByTransactionId` dari Task 1.
- Produces: fungsi `releaseMentoringPayment(tx, transactionId, mentoringStatus)` di `services/membership.ts`, dipakai juga oleh Task 4.

- [ ] **Step 1: Tulis tes gagal**

- Webhook `settlement` untuk transaksi Sesi Mentoring: `Mentoring` menjadi `ACTIVE` dengan `messageDeadline` sekitar 30 hari, kupon `usedAt` terisi, tidak ada `Subscription` baru, dan notifikasi `MENTORING_ACTIVE` untuk pembeli.
- Webhook `deny`: `Mentoring` menjadi `DIBATALKAN`, kupon `usedByTransactionId` kosong, `usedAt` tetap kosong.
- Webhook `settlement` yang dikirim dua kali: kedua respons sama, notifikasi hanya satu.
- Webhook untuk paket Captain tetap membuat `Subscription` (tes `membership.test.ts` yang ada harus tetap lulus).

- [ ] **Step 2: Jalankan tes, pastikan gagal**

Run: `cd apps/api && TEST_DATABASE_URL=... npm test -- test/sesi-mentoring-checkout.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi**

Di `processWebhook`, sesudah update status transaksi berhasil dipindahkan:
- `PAID` dan `trx.mentoringId`: `updateMany` `Mentoring` dengan `status: PENDING_PAYMENT` menjadi `ACTIVE`, `activatedAt`, `messageDeadline` = +30 hari. Jika jumlah baris > 0, kirim notifikasi ke pembeli dan mentor. Tandai kupon `usedAt` bila `usedByTransactionId` = trx.id.
- `FAILED` atau `EXPIRED` dan `trx.mentoringId`: `releaseMentoringPayment` (Mentoring menjadi `DIBATALKAN` bila masih `PENDING_PAYMENT`, kupon dilepas).
- `PAID` tanpa `mentoringId`: alur `Subscription` yang ada, tidak berubah.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Run: perintah yang sama dengan Step 2, lalu `npm test -- test/membership.test.ts`.
Expected: PASS semua.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/services/membership.ts apps/api/test/sesi-mentoring-checkout.test.ts
git commit -m "feat(api): webhook mengaktifkan atau membatalkan Sesi Mentoring"
```

## Task 4: Sapuan kedaluwarsa

**Files:**
- Modify: `apps/api/src/services/mentoring.ts` (fungsi `expireStale`)
- Test: `apps/api/test/sesi-mentoring-checkout.test.ts` (tambah blok)

**Interfaces:**
- Consumes: `releaseMentoringPayment` dari Task 3.

- [ ] **Step 1: Tulis tes gagal**

- Transaksi `PENDING` dengan `createdAt` lebih dari 24 jam lalu, dijalankan `expireStale` menjadi `EXPIRED`, `Mentoring` menjadi `DIBATALKAN`, kupon dilepas.
- Setelah itu pembeli bisa membeli lagi (POST `/mentorings` tidak 409).

- [ ] **Step 2: Jalankan tes, pastikan gagal**

Expected: FAIL.

- [ ] **Step 3: Implementasi**

Di awal `expireStale`: `updateMany` transaksi `PENDING` yang `createdAt` lebih tua dari 24 jam menjadi `EXPIRED`. Lalu cari `Mentoring` `PENDING_PAYMENT` yang transaksinya `FAILED` atau `EXPIRED`, dan panggil `releaseMentoringPayment` untuk tiap baris.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/services/mentoring.ts apps/api/test/sesi-mentoring-checkout.test.ts
git commit -m "feat(api): sapuan kedaluwarsa untuk pembelian Sesi Mentoring"
```

## Task 5: Riwayat, status, dan admin aman untuk plan kosong

**Files:**
- Modify: `apps/api/src/services/membership.ts` (`transactionStatus`, `myTransactions`)
- Modify: `apps/api/src/services/admin.ts` (`transactionSelect`, notifikasi transaksi gagal, `getTransaction`)
- Test: `apps/api/test/sesi-mentoring-checkout.test.ts` (tambah blok)

**Interfaces:**
- Produces: setiap item transaksi punya `jenis: "SESI_MENTORING" | "CAPTAIN" | "CHAMPION"` dan `discount: number`. Bila `plan` null, `planName` = "Sesi Mentoring".

- [ ] **Step 1: Tulis tes gagal**

- `GET /membership/transactions` untuk pembeli yang punya transaksi Sesi Mentoring: item punya `jenis` = `SESI_MENTORING`, tidak melempar error.
- `GET /admin/transactions` mengembalikan transaksi itu tanpa error.

- [ ] **Step 2: Jalankan tes, pastikan gagal**

Expected: FAIL (akses `trx.plan.code` pada null).

- [ ] **Step 3: Implementasi**

Ganti akses `trx.plan.code` dan `t.plan.name` dengan pengecekan null. Tambah `jenis` dan `discount` ke select. Di `admin.ts`, `transactionSelect` ikut memuat `mentoringId` dan `discount`.

- [ ] **Step 4: Jalankan tes, pastikan lulus**

Run: `npm test -- test/sesi-mentoring-checkout.test.ts test/membership.test.ts test/admin.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/services/membership.ts apps/api/src/services/admin.ts apps/api/test/sesi-mentoring-checkout.test.ts
git commit -m "feat(api): riwayat dan admin transaksi mendukung Sesi Mentoring"
```

## Task 6: Dokumen dan verifikasi akhir

**Files:**
- Modify: `docs/api.md` (bagian "Mentoring" dan "Membership dan pembayaran")

- [ ] **Step 1: Perbarui `docs/api.md`**

Tambah respons baru pada `POST /mentorings` (`orderId`, `paymentUrl`, `discount`, `amount`), catat bahwa `POST /admin/mentorings/:id/activate` adalah cadangan, dan sebutkan `jenis` pada riwayat transaksi.

- [ ] **Step 2: Typecheck**

Run: `cd apps/api && npx tsc --noEmit`
Expected: tanpa error.

- [ ] **Step 3: Tes penuh di Postgres lokal**

Run: `cd apps/api && TEST_DATABASE_URL=postgresql://postgres:devpass@localhost:5433/veteran_achieve_test npm test`
Expected: semua tes lulus. Jika Docker belum berjalan, langkah ini belum bisa dijalankan dan harus dilaporkan sebagai belum diverifikasi.

- [ ] **Step 4: Commit**

```bash
git add docs/api.md
git commit -m "docs(api): checkout Sesi Mentoring"
```
