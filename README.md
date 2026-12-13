# Veteran Achieve

Tugas akhir mata kuliah Pemrograman Web: platform web untuk mencari lomba, membentuk tim lomba lewat lobby ala game, dan ikut mentoring dalam satu tempat. Seminar ada sebagai pelengkap.

## Fitur MVP (target UAS)

- **Akun**: registrasi, login, dan profil skill (role utama, skill, portofolio).
- **Discovery**: daftar lomba dengan filter (kategori, tingkat, deadline, biaya, mode, individu/tim), pencarian, halaman detail, bookmark. Seminar versi sederhana.
- **Lobby tim**: buat lobby untuk satu lomba, browse lobby, join/invite, terima/tolak, ready check sampai lobby terkunci jadi tim.
- **Lomba Saya**: laporan pendaftaran, lolos tahap, dan hasil akhir dengan sertifikat. Hasil diverifikasi admin dan tampil di profil.
- **Mentoring**: direktori mentor, paket per tim dan per lomba, booking dua sesi (ide dan review), ulasan, dan honor mentor. Sesi lewat video call eksternal.
- **Notifikasi** dalam aplikasi untuk kejadian lobby, laporan, dan mentoring.
- **Admin**: verifikasi lomba, mentor, dan hasil akhir; tier dan kuota mentor; honor mentor.
- **Belum dibangun:** membership dan pembayaran (gateway belum dipilih). Paket mentoring sementara diaktifkan admin.

Pengguna: peserta, ketua tim (host lobby), mentor, penyelenggara, admin.

## Tim

| Peran | Anggota |
| --- | --- |
| Frontend | Ayman Gavrie Herdian & Irsyaad Yerremia Awwalludin |
| Backend | Muzhaffar Shadiq |
| UI/UX | Muammar Faiz Al Fattah & Zahran Nur Ramadhan |
| PM & QA | Muhammad Faiz Rahman |

## Desain (Figma)

- File desain: https://www.figma.com/design/404328J0fhFkOIY8rbSz8o
- Cakupan: Mahasiswa, Mentor, Admin (desktop) — lihat tab "Desktop".

## Struktur

```
apps/web/   Frontend: Next.js + React + TypeScript + Tailwind
apps/api/   Backend: Express + TypeScript, database PostgreSQL lewat Prisma
            (skema di apps/api/prisma/schema.prisma)
.github/    CI, template PR & issue
```

## Menjalankan di lokal

Butuh Node.js 20 ke atas dan PostgreSQL.

```bash
npm install                      # sekali, dari root repo
cp apps/api/.env.example apps/api/.env   # lalu sesuaikan DATABASE_URL
npm run db:migrate -w apps/api   # bikin tabel dari skema Prisma
npm run dev                      # jalanin web + api barengan
```

Web jalan di http://localhost:3000, API di http://localhost:4000 (cek http://localhost:4000/health).

Sebelum push, cek dulu: `npm run lint -w apps/web`, `npm run build -w apps/web`, `npm run build -w apps/api`. CI menjalankan cek yang sama di setiap PR.

Test API: `docker compose up -d`, lalu jalankan dengan database test yang eksplisit:

```bash
TEST_DATABASE_URL=postgresql://postgres:devpass@localhost:5433/veteran_achieve_test npm test -w apps/api
```

Test memakai database terpisah yang isinya dihapus setiap kali jalan. **Jangan** jalankan test dengan `DATABASE_URL` yang menunjuk ke database produksi, karena `TEST_DATABASE_URL` menentukan database yang dipakai.

## Database

Skema ada di `apps/api/prisma/schema.prisma`, migrasi di `apps/api/prisma/migrations`. File SQL siap pakai (skema dan data seed) ada di `docs/database/veteran_achieve.sql`.

Membuat database kosong dengan data awal:

```bash
npm run db:deploy -w apps/api   # terapkan migrasi (aman untuk database yang sudah ada)
ADMIN_EMAILS=email.admin@gmail.com npm run db:seed -w apps/api
```

Seed membuat kampus UPNVJ, paket FREE dan PRO, kategori, akun admin dari `ADMIN_EMAILS`, serta lomba dan seminar contoh.

Atau impor file SQL langsung: `psql "$DATABASE_URL" -f docs/database/veteran_achieve.sql`.

## Deploy

API dan web bisa dijalankan sebagai dua service terpisah. Variabel lingkungan API ada di `apps/api/.env.example`. Berkas unggahan (CV, foto, bukti) disimpan di tabel `MentorFile` dan `ReportFile` di Postgres, jadi tidak bergantung pada disk server.

Web meneruskan `/api/*` ke API lewat `API_PROXY_TARGET`, supaya cookie login tetap berada di satu domain.

## Kredit library

Proyek ini memakai library pihak ketiga berikut (lisensinya ada di masing-masing paket):

- **API:** Express, Prisma, zod, google-auth-library, helmet, cors, cookie-parser, jsonwebtoken, bcrypt, multer, dotenv, tsx, TypeScript.
- **Web:** Next.js, React, Tailwind CSS, shadcn, @base-ui/react, @phosphor-icons/react, lucide-react, class-variance-authority, clsx, tailwind-merge, tw-animate-css, @fontsource-variable (Inter dan Plus Jakarta Sans), react-router-dom.


## Alur kerja

1. Ambil issue di board GitHub Projects, pindahkan ke **In Progress**.
2. Bikin branch dari `main`, contoh `feat/halaman-login` atau `fix/validasi-form`.
3. Commit, push, lalu buka Pull Request (template-nya otomatis muncul). Tulis `Closes #nomor-issue`.
4. Pindahkan issue ke **Review**. Minimal 1 anggota lain review, dan CI harus hijau.
5. Setelah di-merge, issue pindah ke **Done**.

Jangan push langsung ke `main`, dan jangan commit file `.env`.
