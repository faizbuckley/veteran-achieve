# Pengajuan lomba (Submit a competition): desain BE

Tanggal: 8 Desember 2026
Dasar: PRD Veteran Achieve v0.11, FR-78 (Could), FR-79 (Must), FR-45, FR-23 (pola pengajuan dari luar), FR-36 (keputusan admin).
Status: **draf, menunggu persetujuan.** Belum ada kode untuk fitur ini.

## Tujuan

Publik bisa mengajukan lomba tanpa akun. Admin meninjau, lalu lomba yang disetujui tayang di Beranda seperti lomba buatan admin. Pengaju hanya bisa mengirim, bukan mengubah lomba yang sudah tayang.

## Di luar cakupan

- Frontend (form 2 langkah, antrean admin, halaman konfirmasi). Menyusul setelah BE, seperti pendekatan B pada multi-cabang.
- Akun penyelenggara yang bisa mengelola lombanya sendiri (PRD: ditunda).
- Perubahan lomba setelah tayang lewat form publik. Perubahan diajukan lewat email atau CS, lalu admin mengubahnya lewat FR-45.
- Tombol CS (FR-76) dan laporan. Itu fitur terpisah.

## Pendekatan

Dipilih: **pengajuan publik disimpan di tabel sendiri, lalu disalin menjadi `Kegiatan` dan `KegiatanTrack` saat disetujui.** Pola ini mengikuti pendaftaran mentor (FR-23): kiriman publik masuk ke tabel terpisah dan tidak tampil sebelum admin menyetujui. Data pengaju tidak pernah masuk ke `Kegiatan`.

Alternatif yang ditolak:
- **Pengajuan langsung sebagai `Kegiatan` dengan `published: false`.** Data pengaju bercampur dengan lomba admin, dan status "menunggu konfirmasi email" tidak punya tempat yang rapi. Admin juga bisa tidak sengaja menerbitkan draf orang lain.
- **Akun wajib untuk mengajukan.** PRD meminta form tanpa login. Akun juga menambah peran baru (FR-49), yang belum diputuskan.

## Alur

1. **Pengaju** mengisi form 2 langkah. Langkah 1 identitas: nama depan, nama belakang, company atau universitas (wajib), organisasi (opsional), email kerja, dan nomor telepon. Langkah 2 data lomba: judul, penyelenggara, tingkat, deskripsi, timeline, poster, link Instagram, dan satu atau lebih cabang. Form dikirim bersama token captcha.
2. **Server** memeriksa captcha, batas kiriman, dan isi. Pengajuan disimpan dengan status `MENUNGGU_KONFIRMASI_EMAIL`, dan link konfirmasi dikirim ke email kerja.
3. **Pengaju** mengklik link konfirmasi. Status pindah ke `MENUNGGU`, dan pengajuan masuk antrean admin.
4. **Admin** membuka antrean. Ada peringatan bila judul atau tautan pendaftaran mirip dengan lomba yang sudah ada. Peringatan hanya tampilan dan tidak memblokir.
5. **Setujui:** lomba dibuat sebagai `Kegiatan` yang `published: true`, cabangnya disalin, dan status menjadi `DISETUJUI`. Email persetujuan berisi link lomba yang sudah tayang.
6. **Tolak:** admin wajib mengisi alasan. Status menjadi `DITOLAK`, dan email penolakan berisi link untuk mengajukan ulang dengan data lama sudah terisi.

## Data

Tabel baru:

- `CompetitionSubmission`: `id`, `status` (`MENUNGGU_KONFIRMASI_EMAIL`, `MENUNGGU`, `DISETUJUI`, `DITOLAK`), `firstName`, `lastName`, `company`, `organization?`, `workEmail`, `phone`, `title`, `organizer`, `tingkat`, `description`, `timeline` (JSON, sama dengan `Kegiatan.timeline`), `instagramUrl?`, `registerUrl`, `mode`, `region?`, `emailTokenHash`, `emailTokenExpiresAt`, `resubmitTokenHash?`, `ipAddress`, `rejectReason?`, `reviewedById?`, `reviewedAt?`, `kegiatanId?` (`@unique`, diisi saat disetujui), `createdAt`, `updatedAt`.
- `SubmissionTrack`: satu baris per cabang, kolom mengikuti `KegiatanTrack` plus `requirements`, `deadline`, `mode`, `region?`, `registerUrl?`. Relasi ke `CompetitionSubmission`, cascade.
- `SubmissionFile`: poster, `kind` = `POSTER`, `mime`, `size`, `data` (`Bytes`). Pola sama dengan `MentorFile`, karena berkas disimpan di Postgres dan tetap ada walau server di-deploy ulang.

Perubahan tabel yang sudah ada:

- `Kegiatan`: tambah `submissionId String? @unique` (PRD: `competitions.submission_id`). Hanya diisi untuk lomba hasil pengajuan.
- `KegiatanTrack` (migrasi `20261212120000_lomba_cabang`, belum diterapkan ke neondb): bila keputusan 3 di bawah disetujui, kolom `requirements`, `deadline`, `mode`, `region`, dan `registerUrl` ditambahkan ke migrasi yang sama. Tidak perlu migrasi baru.

## API

Publik:

| Method | Path | Catatan |
|---|---|---|
| POST | `/submissions` | Multipart: field `data` (JSON) dan `poster` (JPG atau PNG, maks. 2 MB). Field `captchaToken`. `201` `{ id, status }` |
| GET | `/submissions/confirm/:token` | Konfirmasi email. Pindah ke `MENUNGGU`. Bila sudah dikonfirmasi, tetap `200` tanpa efek lain. Token kedaluwarsa `410` |
| GET | `/submissions/resubmit/:token` | Data pengajuan lama untuk form ulang, tanpa isi poster |
| POST | `/submissions/resubmit/:token` | Membuat pengajuan baru dari data lama. Pengajuan lama tetap tersimpan sebagai riwayat |
| GET | `/kegiatan/:id/poster` | Poster lomba yang tayang. Berkas dari `SubmissionFile` |

Admin (`/admin/submissions`, peran ADMIN):

| Method | Path | Catatan |
|---|---|---|
| GET | `/admin/submissions` | Daftar, filter `status`, pencarian `q`, berhalaman |
| GET | `/admin/submissions/:id` | Detail, termasuk cabang dan daftar lomba yang mirip |
| POST | `/admin/submissions/:id/approve` | Hanya dari `MENUNGGU`. Satu transaksi: buat `Kegiatan` dan cabangnya, isi `kegiatanId`. `200` |
| POST | `/admin/submissions/:id/reject` | `{ reason }` 3-200 karakter, wajib. Hanya dari `MENUNGGU` |

Perubahan lomba setelah tayang memakai endpoint FR-45 yang sudah ada.

## Aturan

- **Isian lomba memakai aturan FR-45.** Approve memanggil `kegiatanInput` yang sama dengan form admin. Bila gagal, approve ditolak dengan pesan kolom yang kurang, seperti publish FR-45.
- **Pemilik lomba.** `Kegiatan.createdById` diisi dengan id admin yang menyetujui, karena pengaju tidak punya akun.
- **Poster.** JPG atau PNG, maks. 2 MB, dicek dari isinya dengan `sniffKind` seperti FR-23. Setelah disetujui, `Kegiatan.posterUrl` diisi `/kegiatan/:id/poster`.
- **Cabang.** Minimal satu cabang. Setiap cabang punya `minMembers` dan `maxMembers` antara 1 dan 10 (FR-79). Lomba individu memakai 1 sampai 1.
- **Batas kiriman.** Lihat bagian keputusan.
- **Kontak pribadi.** Email kerja dan nomor telepon hanya dipakai untuk konfirmasi dan notifikasi. Tidak ditampilkan ke publik.
- **Retensi IP.** `ipAddress` hanya untuk batas kiriman dan dihapus setelah 30 hari.

## Keamanan dan batas kiriman

- Captcha diverifikasi di server sebelum data disimpan. Tanpa token yang sah, permintaan ditolak dengan `400`.
- Batas per IP: memakai `rateLimit(10, 60 * 60_000)` yang sudah ada. Catatan: `rateLimit` hanya di memori, jadi tidak tahan banyak instance.
- Batas per email kerja: 3 pengajuan per 24 jam, dihitung dari tabel `CompetitionSubmission`.
- Token konfirmasi dan token ajukan ulang disimpan sebagai hash. Tokennya acak, 32 byte.
- Pengajuan yang belum dikonfirmasi tidak pernah tampil di antrean admin atau di publik.

## Email

Belum ada pengiriman email di kode. Notifikasi yang ada hanya dalam aplikasi (`notify`). Dibutuhkan satu adaptor email:
- Dengan penyedia yang dikonfigurasi, email dikirim sungguhan.
- Tanpa konfigurasi (dev dan tes), tautan konfirmasi dan penolakan dicetak ke log. Tes membaca tautan dari log atau dari fungsi adaptor yang diuji.

## Keputusan

Keputusan dari pengguna:

1. **Captcha.** Cloudflare Turnstile (gratis, perlu kunci situs dan kunci rahasia), atau tanpa captcha dulu dan hanya memakai batas kiriman? Rekomendasi saya: Turnstile.
2. **Penyedia email.** Resend, SMTP (mis. Gmail app password, terbatas untuk volume kecil), atau lainnya? Rekomendasi saya: Resend. Pengguna perlu membuat akun dan memberikan kunci API.
3. **Format, wilayah, deadline, dan tautan pendaftaran per cabang.** PRD (FR-79) menaruh ini di cabang. Desain cabang sebelumnya menundanya sampai frontend siap. Form pengajuan butuh data ini sekarang. Usulan saya: pindahkan ke `KegiatanTrack` sekarang, karena migrasinya belum diterapkan ke neondb. Konsekuensinya, `Kegiatan.mode` dan `Kegiatan.region` tidak lagi dipakai dari FR-45, dan form admin ikut berubah. Alternatif: simpan di `Kegiatan` dan batasi satu format per lomba. Itu tidak sesuai PRD untuk lomba dengan cabang berbeda.

Keputusan saya (bisa diubah):

- Cabang diizinkan untuk semua jenis lomba, termasuk individu (1 sampai 1). Batas `requireTrackableEvent` yang sekarang hanya TIM diubah. Lobby tetap hanya untuk TIM.
- Konfirmasi email berlaku 24 jam.
- `registerUrl` di `Kegiatan` diisi dari cabang pertama bila keputusan 3 tidak diambil. Bila tautan berbeda per cabang, keputusan 3 wajib.

## Tes yang direncanakan

- Pengajuan tanpa captcha atau dengan captcha palsu ditolak.
- Konfirmasi email: token benar mengubah status; token salah, kedaluwarsa, atau dipakai dua kali tidak mengubah apa pun.
- Pengajuan yang belum dikonfirmasi tidak muncul di `/admin/submissions` dan tidak bisa disetujui.
- Batas per email (ke-4 ditolak) dan per IP.
- Poster lebih dari 2 MB, dan berkas yang isinya bukan JPG atau PNG, ditolak.
- Approve membuat `Kegiatan` published dengan `submissionId`, `createdById` admin, dan cabang yang sama jumlahnya.
- Approve dua kali ditolak (409). Tolak tanpa alasan ditolak (400).
- Reject mengirim tautan ajukan ulang; ajukan ulang membuat pengajuan baru dan pengajuan lama tetap ada.
- Judul mirip ditandai di detail admin, tetapi tidak menghalangi approve.
- Poster lomba yang tayang bisa dibaca publik; pengajuan yang belum disetujui tidak bisa.

## Urutan pengerjaan

1. Keputusan 1 sampai 3 dari pengguna.
2. Skema dan migrasi (ikut migrasi cabang bila keputusan 3 disetujui).
3. Adaptor email dan captcha, dengan fallback log.
4. Endpoint publik (kiriman, konfirmasi, ajukan ulang, poster).
5. Endpoint admin (daftar, detail, setujui, tolak).
6. Tes, typecheck, lalu commit setelah persetujuan.
