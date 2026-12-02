# Data Lomba dan Profil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** API lomba dan profil mengikuti PRD v0.9 (FR-3, 5, 6, 8, 45).

**Architecture:** Satu migrasi menambah kolom di `Kegiatan` dan `SkillProfile`. Aturan ada di skema zod; route dan service hanya meneruskan kolom baru.

**Tech Stack:** Express 5, TypeScript, zod 4, Prisma 6, PostgreSQL 17, `node:test`.

**Spec:** [docs/superpowers/specs/2026-12-01-data-lomba-profil-design.md](../specs/2026-12-01-data-lomba-profil-design.md)

## Global Constraints

- Semua perintah dijalankan dari `apps/api`. Database: `docker compose up -d` (port 5433).
- Satu file tes: `npx tsx test/prepare-db.ts`, lalu `node --import tsx --import ./test/setup-env.ts --test test/<file>.test.ts`. Semua: `npm test`.
- Branch `feat/skema-prd-v09`. Tidak ada dependency baru.
- Pesan error dan dokumentasi berbahasa Indonesia.
- Kolom baru boleh `NULL` atau kosong di database; kewajiban dijaga di zod.
- Link hanya `http`/`https`.
- Aturan lobby tidak berubah (`teamSizeMin` belum dipakai lobby). Endpoint auth tidak berubah.

## Review Focus

1. Lomba lama dengan kolom baru `NULL` lalu di-`PATCH` sebagian: dijawab 400 per kolom, tidak pernah tersimpan sebagai tanggal 1970 (`z.coerce.date()` mengubah `null` menjadi 1970). Task 1.
2. Isian form kosong (`""`): `prizePool` menjadi `null` (bukan 0); tanggal wajib ditolak. Task 1.
3. `prizePool` melebihi batas `Int` database: 400, bukan 500. Task 1.
4. Detail lomba lama: `timeline` dikirim `[]`, bukan `null`. Task 2.
5. URL proyek atau sertifikat `javascript:`: ditolak. Task 3.

---

### Task 1: Migrasi dan validasi lomba (admin)

**Files:**
- Modify: `prisma/schema.prisma`, `prisma/seed.ts`, `src/schemas/kegiatan.ts`, `src/services/kegiatan.ts`, `docs/api.md` (di root repo)
- Create: `prisma/migrations/20261201120000_data_lomba_profil/migration.sql`, `test/kegiatan.test.ts`

**Interfaces:**
- Produces (Prisma):
  - `enum Region { JABODETABEK JAWA LUAR_JAWA }`
  - `Kegiatan`: `registrationOpenAt DateTime?`, `announcementAt DateTime?`, `teamSizeMin Int?`, `region Region?`, `requirements String?`, `timeline Json?`, `guidebookUrl String?`, `prizePool Int?`, `@@index([region])`; kolom `prize` dihapus
  - `SkillProfile`: `specialties String[] @default([])`, `interests String[] @default([])`, `projects Json @default("[]")`, `certificates Json @default("[]")`
- Produces (API): input admin memakai nama kolom yang sama; `timeline` disimpan sebagai `{ label: string, date: string ISO }[]`.

- [ ] **Step 1: Tulis tes yang gagal** di `test/kegiatan.test.ts` (setup sama dengan `test/errors.test.ts`; kirim sebagai `ADMIN`)

```ts
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const lombaBody = (o: Record<string, unknown> = {}) => ({
  jenis: "LOMBA", title: "Lomba Uji", organizer: "Panitia",
  description: "Deskripsi lomba untuk test.", mode: "ONLINE",
  registerUrl: "https://example.com/daftar", categoryId: base.category.id, tingkat: "NASIONAL",
  tipePeserta: "TIM", teamSizeMin: 2, teamSizeMax: 4,
  registrationOpenAt: iso(1), deadline: iso(10), announcementAt: iso(20),
  requirements: "Mahasiswa aktif", ...o,
});
```

| Nama tes | Kirim | Harapan |
|---|---|---|
| menyimpan semua kolom baru | `prizePool: 5000000`, `guidebookUrl`, `timeline: [{ label: "Penyisihan", date: iso(12) }]` | 201; nilai kembali sama |
| urutan tanggal | `registrationOpenAt: iso(11)`; terpisah `announcementAt: iso(9)` | 400; `fields.registrationOpenAt`; `fields.announcementAt` |
| anggota tim | `teamSizeMin: 5`; `teamSizeMin: undefined`; `teamSizeMin: 1` | 400; `fields.teamSizeMin` |
| lomba individu | `tipePeserta: "INDIVIDU"` | 201; `teamSizeMin` dan `teamSizeMax` `null` |
| wilayah | `mode: "OFFLINE"` dan `"HYBRID"` tanpa `region`; `"ONLINE"` dengan `region: "JAWA"` | 400 `fields.region`; 201 dengan `region: null` |
| tanggal wajib kosong | `registrationOpenAt: null`; `announcementAt: ""` | 400 pada kolom itu |
| total hadiah | `prizePool: ""`; `prizePool: 3_000_000_000`; `fee: 3_000_000_000` | 201 `null`; 400 `fields.prizePool`; 400 `fields.fee` |
| timeline dan guidebook | 11 baris timeline; `guidebookUrl: "javascript:alert(1)"` | 400 `fields.timeline`; `fields.guidebookUrl` |
| `prize` tidak dikenal lagi | `prize: "Rp5 juta"` | 400 |
| PATCH lomba lama | `createLomba(...)`, lalu `PATCH { title: "Judul baru" }` | 400 dengan `fields.registrationOpenAt`, `announcementAt`, `requirements`; `registrationOpenAt` di database tetap `null` |

- [ ] **Step 2: Jalankan** `test/kegiatan.test.ts`. Harapan: FAIL (kolom belum dikenal).
- [ ] **Step 3: Ubah `schema.prisma` dan buat migrasi.** `prisma migrate dev` menolak jalan non-interaktif bila ada kolom dihapus, jadi: hasilkan SQL dengan `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`, simpan sebagai `migration.sql`, lalu `npx prisma migrate deploy` dan `npx prisma generate`. Sebelum `deploy`, cek database dev: bila ada `prize` terisi pada baris yang `id`-nya tidak diawali `seed-`, berhenti dan tanya japs.
- [ ] **Step 4: Ubah `lombaSchema`, `toDbData`, `LOMBA_ONLY`** di `src/schemas/kegiatan.ts`
  - Tanggal wajib (`deadline`, `registrationOpenAt`, `announcementAt`, `startsAt`): `null` dan `""` dijadikan `undefined` sebelum coerce.
  - `prizePool`: `""` jadi `null`; integer 0 sampai `2_000_000_000`. `fee` mendapat batas atas yang sama.
  - `guidebookUrl`: `""` jadi `null`. `requirements`: 1-2000. `timeline`: maks. 10, `label` 2-80; `null` atau tidak ada = `[]`.
  - Aturan silang di satu `superRefine`: `registrationOpenAt < deadline < announcementAt`; `region` wajib bila `OFFLINE`/`HYBRID`; `teamSizeMax` dan `teamSizeMin` wajib bila `TIM`, `2 <= min <= max`. Batas `min(2).max(20)` yang ada tetap berlaku untuk `TIM`.
  - `toDbData`: `region` `null` bila `ONLINE`; ukuran tim `null` bila `INDIVIDU` (terima nilai apa pun yang dikirim lalu buang); cabang `SEMINAR` mengisi semua kolom lomba baru dengan `null` (`timeline`: `Prisma.DbNull`).
- [ ] **Step 5: Perbarui `listSelect`** (`prize` diganti `prizePool`; tambah `registrationOpenAt`, `region`) dan seed: lomba contoh mengisi semua kolom baru (`registrationOpenAt` kemarin, pengumuman 14 hari setelah deadline, `prizePool: 5_000_000`, minimal 2 untuk `TIM`, ukuran tim `null` untuk `INDIVIDU`).
- [ ] **Step 6: Perbarui `docs/api.md`** bagian "Kolom `POST /admin/kegiatan`" dengan kolom dan aturan dari spec.
- [ ] **Step 7: Jalankan** `npm run build` dan `npm test`. Harapan: lolos, 0 gagal. `npm run db:seed` selesai tanpa error.
- [ ] **Step 8: Commit** `Add PRD v0.9 competition fields and validation`

### Task 2: Daftar dan detail lomba publik

**Files:**
- Modify: `src/schemas/kegiatan.ts` (`listQuery`), `src/routes/kegiatan.ts`, `docs/api.md`
- Test: `test/kegiatan.test.ts`

**Interfaces:**
- Consumes: kolom Task 1.
- Produces: `GET /kegiatan?region=`; detail menambah `requirements`, `timeline` (selalu array), `guidebookUrl`, `announcementAt`, `teamSizeMin`.

- [ ] **Step 1: Tulis tes yang gagal**
  - `filter wilayah`: dua lomba `OFFLINE` (`JAWA`, `JABODETABEK`); `?region=JAWA` hanya mengembalikan yang `JAWA`; `?region=BANDUNG` dijawab 400.
  - `kartu memuat tanggal buka dan total hadiah`: item punya `registrationOpenAt`, `prizePool`, `region`; tidak punya `prize`.
  - `lomba yang belum buka tetap tampil`: `registrationOpenAt` 3 hari lagi tetap ada di daftar.
  - `detail memuat kolom baru`: nilai `requirements`, `timeline`, `guidebookUrl`, `announcementAt`, `teamSizeMin` sama dengan yang disimpan.
  - `detail lomba lama`: dari `createLomba` polos, `timeline` `deepEqual []`.
- [ ] **Step 2: Jalankan.** Harapan: FAIL pada filter dan detail.
- [ ] **Step 3: Implementasi** filter `region` di `listQuery` dan `where`; kolom detail di `GET /:id` dengan `timeline ?? []`.
- [ ] **Step 4: Perbarui `docs/api.md`** (filter `region`, isi kartu dan detail).
- [ ] **Step 5: Jalankan** `npm run build` dan `npm test`. Harapan: lolos.
- [ ] **Step 6: Commit** `Add region filter and competition detail fields`

### Task 3: Profil

**Files:**
- Modify: `src/schemas/profile.ts`, `src/services/profile.ts`, `docs/api.md`
- Test: `test/profile.test.ts`

**Interfaces:**
- Consumes: kolom `SkillProfile` Task 1.
- Produces: `PATCH /me/profile` menerima `specialties`, `interests`, `projects`, `certificates` (`{ title: string, url: string | null }[]`); `GET /me` dan `GET /users/:id` mengembalikannya di `skillProfile`.

- [ ] **Step 1: Tulis tes yang gagal**
  - `menyimpan kolom profil baru`: `interests: ["AI", " ai ", "Web"]` tersimpan `["AI", "Web"]`; proyek tanpa `url` tersimpan `url: null`; tampil di `GET /users/:id`.
  - `proyek dan sertifikat divalidasi`: `url: "javascript:alert(1)"`, `title: "x"`, dan 11 item dijawab 400 (kedua kolom); 21 `specialties` dijawab 400.
  - `angkatan 2023 sampai 2026`: 2022 dan 2027 dijawab 400 `fields.angkatan`; 2023 dan 2026 diterima.
  - `mainRole wajib`: pengguna baru mengirim hanya `interests` dijawab 400 `fields.mainRole`, `skillProfile.count() === 0`.
  - `ubah sebagian`: `PATCH { projects: [] }` mengosongkan proyek tanpa mengubah `skills` dan `certificates`.
- [ ] **Step 2: Jalankan** `test/profile.test.ts`. Harapan: FAIL.
- [ ] **Step 3: Implementasi.** Aturan `skills` dipakai bersama oleh `specialties` dan `interests`; `projects` dan `certificates` satu skema `strictObject` (`title` 2-100, `url` default `null`), maks. 10; `angkatan` `min(2023).max(2026)`. Di service, tambahkan empat kolom ke `profileSelect`, `touchesSkill`, `update`, dan `create`.
- [ ] **Step 4: Perbarui tabel `PATCH /me/profile`** di `docs/api.md`.
- [ ] **Step 5: Jalankan** `npm run build` dan `npm test`. Harapan: lolos.
- [ ] **Step 6: Commit** `Add PRD v0.9 profile fields`
