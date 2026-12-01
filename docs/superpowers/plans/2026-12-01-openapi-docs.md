# OpenAPI Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Swagger UI di `/docs` untuk semua endpoint API yang sudah jalan.

**Architecture:** `src/openapi/document.ts` merakit satu dokumen dari file `paths/*`; `src/openapi/router.ts` menyajikannya. Schema input diimpor dari `src/schemas`.

**Tech Stack:** Express 5, Zod 4, zod-openapi, swagger-ui-express, node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-openapi-docs-design.md`

## Global Constraints

- Perilaku endpoint tidak berubah.
- `docs/api.md` tidak diubah.
- Tidak ada commit tanpa diminta.

## Review Focus

- Production tanpa `DOCS_ENABLED`: `/docs` dan `/openapi.json` harus 404.
- Route baru tanpa dokumentasi harus menggagalkan test.
- Penanda login yang salah (publik ditulis butuh login, atau sebaliknya) harus menggagalkan test.
- Path parameter di URL tetapi tidak dideklarasikan harus menggagalkan test.
- Tombol "Try it out" harus mengarah ke `/api/...`, kecuali `/health`.

---

### Task 1: Penyajian docs dan flag

**Files:** Create `src/openapi/{document,router}.ts`, `test/openapi.test.ts`. Modify `src/app.ts`, `src/lib/env.ts`, `.env.example`, `package.json`.

**Interfaces:**
- Produces: `openApiDocument`; `docsRouter: Router`; `docsEnabled(nodeEnv: string | undefined, flag: "true" | "false" | undefined): boolean`.

- [ ] Install `zod-openapi`, `swagger-ui-express`, dan `@types/swagger-ui-express` (dev) di workspace `apps/api`.
- [ ] Test: `docsEnabled` untuk empat kombinasi; `GET /openapi.json` 200 dan `GET /docs/` 200 di env test.
- [ ] Jalankan, pastikan gagal. Implementasikan. Jalankan, pastikan lolos.

### Task 2: Dokumentasi semua endpoint

**Files:** Create `src/openapi/common.ts`, `src/openapi/models.ts`, `src/openapi/paths/{system,auth,me,users,master,lobbies,kegiatan,admin}.ts`. Modify `src/routes/index.ts` (ekspor daftar mount), `test/openapi.test.ts`.

**Interfaces:**
- Produces: `mounts: [prefix: string, router: Router][]` dari `routes/index.ts`; tiap file `paths/*` mengekspor objek paths.

- [ ] Test: himpunan `METHOD /path` dari `mounts` (+ `GET /health`) sama dengan isi dokumen.
- [ ] Test: tiap `{param}` dideklarasikan; tanpa cookie, operasi ber-`security` membalas 401 dan operasi publik tidak.
- [ ] Jalankan, pastikan gagal. Tulis paths. Jalankan, pastikan lolos.

### Task 3: Verifikasi

- [ ] `npm run build -w apps/api` dan `npm test -w apps/api` lolos.
- [ ] Cocokkan response asli dengan schema response (skrip sementara, tidak disimpan di repo).
- [ ] Buka `/docs` di browser, coba satu endpoint publik; cek mode production.
