# API Veteran Achieve (draft v0.3)

Base URL: `/api`. Format JSON. Sesi: JWT di cookie `httpOnly` (`SameSite=Lax`).
Auth: `-` publik, `U` login, `H` host lobby, `M` mentor, `A` admin.
Prioritas mengikuti PRD (M = Must, S = Should, C = Could). Tandai di sini sebelum dipakai FE (NFR-12).

**Status:** yang sudah bisa dipakai: Auth dan akun, Kegiatan (termasuk bookmark dan admin), Lobby (tanpa chat dan rekomendasi). Mentoring, Membership, dan Admin (mentor, transaksi) **belum dibuat**.

## Konvensi

- Sukses: `{ "data": ... }`; daftar berhalaman menambah `"meta": { "page", "limit", "total", "totalPages" }`. `204` tanpa body.
- Pagination: `?page=1&limit=12` (maks. 50; daftar admin default 20).
- Error: `{ "error": { "code": "...", "message": "...", "fields": { "nama": "..." } } }` (`fields` hanya untuk error validasi).
- FE wajib mengirim cookie: `fetch(url, { credentials: "include" })`.

| Status | `code` | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input salah |
| 400 | `INVALID_JSON` | Body bukan JSON valid |
| 401 | `UNAUTHORIZED` | Belum login atau sesi tidak berlaku |
| 403 | `FORBIDDEN` | Peran tidak cukup |
| 403 | `PROFILE_INCOMPLETE` | Role utama belum diisi; arahkan ke halaman profil (FR-3) |
| 403 | `QUOTA_EXCEEDED` | Batas paket tercapai; tampilkan ajakan upgrade (FR-42) |
| 404 | `NOT_FOUND` | Data atau endpoint tidak ada |
| 409 | `CONFLICT` | Bentrok dengan keadaan data |
| 413 | `PAYLOAD_TOO_LARGE` | Body terlalu besar |
| 429 | `RATE_LIMITED` | Terlalu banyak percobaan |
| 500 | `INTERNAL_ERROR` | Kesalahan server |

## Auth dan akun

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| GET | `/auth/google` | - | FR-1 | Redirect ke Google. `?returnTo=/path` opsional. Rate limit (NFR-13) |
| GET | `/auth/google/callback` | - | FR-1, NFR-1 | Cek signature, aud, `email_verified`, domain; set cookie. Rate limit (NFR-13) |
| POST | `/auth/logout` | U | FR-2 | `204` |
| GET | `/me` | U | FR-3 | Profil, peran, paket aktif, `usage.bookmarks` |
| PATCH | `/me/profile` | U | FR-3, 46 | Kirim hanya kolom yang diubah; balasan sama dengan `GET /me` |
| DELETE | `/me` | U | FR-46 | `204`; akun dianonimkan, cookie dihapus |
| GET | `/users` | U | FR-16, 48 | Cari orang untuk diundang: `q` (nama), `facultyId`, `studyProgramId`; hanya peserta dengan role utama, tanpa diri sendiri |
| GET | `/users/:id` | U | FR-3 | Profil publik (tanpa email) |
| GET | `/master/faculties` | U | NFR-22 | `[{ id, name, code, programs: [{ id, name, level }] }]`, sebatas kampus pengguna |

Login gagal dialihkan ke `WEB_ORIGIN/login?error=<kode>`: `google_denied`, `state_mismatch`, `google_failed`, `email_unverified`, `domain_not_allowed`, `mentor_pending`, `account_deleted`.

### `PATCH /me/profile`

| Kolom | Aturan |
|---|---|
| `facultyId` | angka atau `null`; harus milik kampus pengguna |
| `studyProgramId` | angka atau `null`; `facultyId` terisi otomatis. Ganti fakultas mengosongkan prodi lama |
| `angkatan` | 2023 sampai 2026, atau `null` |
| `mainRole` | 2-50 karakter; **wajib** saat pertama kali mengisi kolom profil skill di bawah |
| `skills`, `specialties`, `interests` | maks. 20, tiap item 1-40 karakter; kembar dibuang |
| `projects`, `certificates` | maks. 10 item `{ title, url }`; `title` 2-100 karakter; `url` `http`/`https` atau kosong (disimpan `null`). Kirim `[]` untuk mengosongkan |
| `portfolio` | URL `http`/`https` atau `null` |
| `history` | maks. 2000 karakter atau `null` |

Kolom lain ditolak. `profileComplete` bernilai `true` bila `mainRole` terisi.

### `DELETE /me`

Data pribadi, profil skill, bookmark, notifikasi, peran, dan pengajuan mentor dihapus; transaksi dan langganan tetap ada. Login lagi dengan email yang sama membuat akun baru yang kosong (status Pro tidak ikut). Ditolak (409) selama pengguna masih ada di tim aktif (lobby Terbuka, Siap dikunci, atau Penuh) atau punya Sesi Mentoring aktif (FR-46). Tim yang sudah Terkunci tidak memblokir. Permintaan yang masih menunggu dibatalkan yang menunggu dibatalkan; tim yang sudah terkunci tetap tercatat. Pembatalan sesi mentoring menyusul bersama modul mentoring.

## Kegiatan (lomba dan seminar)

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| GET | `/kegiatan` | - | FR-5-7, 11 | `jenis` (default `LOMBA`), `q`, `categoryId`, `tingkat`, `mode`, `region` (`JABODETABEK\|JAWA\|LUAR_JAWA`), `fee=free\|paid`, `tipePeserta`, `deadlineBefore`, `sort=deadline\|newest`. Hanya `published` dan `visibleUntil >= now`; lomba yang belum buka pendaftaran tetap tampil. Kartu memuat `registrationOpenAt`, `deadline`, `mode`, `fee`, `prizePool`, `region`, `teamSizeMin`, `description`, `createdAt` |
| GET | `/kegiatan/:id` | - | FR-8 | Kartu + `requirements`, `timeline` (selalu array), `guidebookUrl`, `announcementAt`, `registerUrl`, dan lobby OPEN untuk lomba tim |
| GET | `/categories` | - | FR-6 | |
| POST | `/kegiatan/:id/bookmark` | U | FR-9 | `201` baru, `200` sudah ada; `{ kegiatanId, quota: { used, max } }`. Hanya lomba yang tayang |
| DELETE | `/kegiatan/:id/bookmark` | U | FR-9 | `204`, juga bila belum di-bookmark |
| GET | `/me/bookmarks` | U | FR-9 | Terbaru dulu; item = kartu lomba + `bookmarkedAt`, `expired`; `meta.quota` |
| GET | `/admin/kegiatan` | A | FR-45 | Semua status, filter `jenis`, `published` |
| GET | `/admin/kegiatan/:id` | A | FR-45 | |
| POST | `/admin/kegiatan` | A | FR-45 | Kolom mengikuti `jenis`; selalu tersimpan sebagai draf |
| PATCH | `/admin/kegiatan/:id` | A | FR-45 | |
| DELETE | `/admin/kegiatan/:id` | A | FR-45 | Ditolak bila sudah ada lobby |
| POST | `/admin/kegiatan/:id/publish` | A | FR-45 | `{ "published": true }` |
| GET | `/admin/kegiatan/:id/tracks` | A | FR-79 | Cabang lomba tim, urut dibuat. Tiap cabang memuat `_count.lobbies` |
| POST | `/admin/kegiatan/:id/tracks` | A | FR-79 | `{ name, minMembers, maxMembers, category?, description?, slotTim?, fee?, prizePool?, guidebookUrl? }`. `minMembers` dan `maxMembers` 1-10, min tidak boleh lebih besar dari maks. Nama unik per lomba (409). Hanya lomba `LOMBA` `TIM`. `201` |
| PATCH | `/admin/kegiatan/:id/tracks/:trackId` | A | FR-79 | Sebagian kolom dari POST. Rentang min/maks dicek ulang (409 bila nama ganda) |
| DELETE | `/admin/kegiatan/:id/tracks/:trackId` | A | FR-79 | `204`. `409` bila cabang sudah dipakai lobby |

Bookmark: `max: null` berarti tanpa batas. Free dibatasi `Plan.maxBookmarks` (5). Lomba yang sudah lewat tetap memakan kuota sampai dihapus; yang ditarik admin disembunyikan dan tidak dihitung. Seminar belum bisa di-bookmark (menunggu keputusan produk).

Kolom `POST /admin/kegiatan`: umum `title`, `organizer`, `description`, `mode`, `fee` (0 sampai 2.000.000.000), `registerUrl`, `posterUrl`; SEMINAR `startsAt`, `location`, `speaker`; LOMBA seperti tabel di bawah. Link harus `http`/`https`. Kolom di luar daftar ditolak.

| Kolom LOMBA | Aturan |
|---|---|
| `categoryId`, `tingkat`, `tipePeserta` | wajib |
| `registrationOpenAt` | wajib; sebelum `deadline` |
| `deadline` | wajib; tutup pendaftaran |
| `announcementAt` | wajib; sesudah `deadline` |
| `teamSizeMin`, `teamSizeMax` | wajib bila `TIM`: `teamSizeMax` 2-20, `teamSizeMin` 2 sampai `teamSizeMax`. Bila `INDIVIDU`, nilai apa pun dibuang dan disimpan `null` |
| `region` | `JABODETABEK`, `JAWA`, `LUAR_JAWA`. Wajib bila `mode` `OFFLINE`/`HYBRID`; disimpan `null` bila `ONLINE` |
| `requirements` | wajib; syarat peserta, maks. 2000 karakter |
| `timeline` | daftar `{ label, date }`, maks. 10; `label` 2-80 karakter; boleh kosong |
| `guidebookUrl` | URL, boleh kosong |
| `prizePool` | rupiah 0 sampai 2.000.000.000, boleh kosong (`""` atau `null` jadi `null`) |

Tanggal dikirim sebagai teks ISO 8601 (`2026-12-31`, `2026-12-31T09:00:00+07:00`, atau `2026-12-31T09:00`); angka, boolean, dan format lain ditolak. Tanggal yang dikirim `null` atau `""` ditolak sebagai belum diisi. Pada `PATCH`, lomba yang dibuat sebelum kolom ini ada harus melengkapi kolom wajib yang masih kosong.

## Lobby

Aturan lengkap dan transisi status ada di [lobby.md](lobby.md). Semua aksi `POST` membalas **detail lobby** terbaru, kecuali disebut lain.

| Method | Path | Auth | FR | Body / catatan |
|---|---|---|---|---|
| GET | `/lobbies` | U | FR-13, 48 | `q` mencari nama tim atau judul lomba, tidak peka huruf besar-kecil. Hanya `OPEN` dan `READY`. Lobby dengan 3 permintaan kedaluwarsa sejak host terakhir menjawab disembunyikan (FR-57); `slowResponder` menandai lobby itu. `kegiatanId`, `trackId` (cabang), `role` (tulisan persis seperti di `openRoles`), `facultyId` dan `studyProgramId` (milik host), `page`, `limit` |
| POST | `/lobbies` | U | FR-12, 21, 79 | `{ kegiatanId, teamName, slots, rolesNeeded, description?, trackId? }`; `rolesNeeded` berisi `slots - 1` role; `description` maksimal 500 karakter, kosong jika tidak diisi. `trackId` wajib bila lomba punya lebih dari satu cabang (400); `slots` tidak boleh melebihi `maxMembers` cabang. Lomba tanpa cabang memakai cabang default. `201` |
| PATCH / POST | `/lobbies/:id` / `/lobbies/:id/edit` | H | FR-93 | `{ teamName?, description?, slots?, openRoles? }`, minimal satu. Nama dan deskripsi boleh diubah sampai `DISBANDED`; `slots` dan `openRoles` hanya sebelum `LOCKED` (409), `slots` tidak boleh di bawah jumlah anggota atau di atas batas cabang, `openRoles` harus sebanyak slot kosong (400). Permintaan untuk role yang dihapus atau saat jadi `FULL` otomatis ditolak. Tercatat di `history` |
| GET | `/lobbies/:id` | U | FR-20 | Detail; dipakai polling |
| GET | `/lobbies/by-code/:code` | - | tautan | Pratinjau: `id, teamName, status, slots, filledSlots, openRoles, kegiatan`. Rate limit |
| POST | `/lobbies/:id/join-requests` | U | FR-14 | `{ role, note }`. `note` 20-300 karakter, tanpa kontak pribadi. `201`. Membuat tanda ikut lomba `LOOKING` |
| POST | `/lobbies/:id/join-requests/:userId/accept` | H | FR-15 | |
| POST | `/lobbies/:id/join-requests/:userId/reject` | H | FR-15 | `{ reason }` wajib, 3-200 karakter. Terlihat pemohon sebagai `me.reason` |
| POST | `/lobbies/by-code/:code/join` | U | FR-51 | `{ role }`. Langsung menjadi anggota selama slot dan role masih kosong. `201`. `409` bila penuh atau sudah anggota |
| POST | `/lobbies/:id/invites` | H | FR-16 | `{ userId, role }`. `201` |
| POST | `/lobbies/:id/invites/accept` | U | FR-16 | Oleh yang diundang |
| POST | `/lobbies/:id/invites/reject` | U | FR-16 | Oleh yang diundang |
| POST | `/lobbies/:id/invite-code/regenerate` | H | tautan | Kode lama tidak berlaku |
| POST | `/lobbies/:id/leave` | U | FR-17 | Anggota keluar, atau peminta membatalkan permintaan. Host keluar = status host pindah |
| POST | `/lobbies/:id/kick/:userId` | H | FR-17, FR-94 | `{ reason, note }` wajib untuk anggota: `reason` salah satu `TIDAK_AKTIF`, `TIDAK_COCOK`, `TIDAK_KOMITMEN`, `LAINNYA`; `note` 10-300 karakter. Hanya sebelum `LOCKED`. Yang dikeluarkan dapat notifikasi `LOBBY_KICKED` dan melihat `me.kick`; tercatat di `history` (hanya anggota). Membatalkan undangan tanpa body |
| POST | `/lobbies/:id/ready` | U | FR-18 | `{ ready: true \| false }` (default `true`). Aktif saat `READY` atau `FULL` |
| POST | `/lobbies/:id/lock` | H | FR-18 | Mengunci tim (`LOCKED`) saat semua anggota sudah Siap. Tidak otomatis |
| POST | `/lobbies/:id/disband` | H | FR-19 | |
| POST | `/lobbies/:id/decision` | U (anggota) | FR-58 | `{ choice: "LANJUT" | "BUBAR" }` di 24 jam sebelum tutup pendaftaran. Berlaku setelah host dan minimal satu anggota lain setuju |
| POST | `/lobbies/:id/reports` | U (anggota, tim terkunci) | FR-60 to 62 | Multipart: `kind` (`REGISTERED`, `STAGE`, `RESULT`), `stageName`, `rank`, berkas `file`. Bukti pendaftaran dan lolos tahap langsung tercatat. Hasil akhir menunggu admin. Satu bukti pendaftaran per tim |
| GET | `/lobbies/:id/messages` | U (anggota) | FR-22 | Chat tim. 50 pesan terakhir, atau `?after=ISO` untuk pesan yang lebih baru (polling 3-5 detik) |
| POST | `/lobbies/:id/messages` | U (anggota) | FR-22 | `{ body }` 1-500 karakter. `201` |
| GET | `/reports/:id/file` | U (anggota tim atau admin) | FR-62 | Unduh bukti atau sertifikat |
| GET | `/me/lobbies` | U | FR-21 | Berhalaman; lobby yang saya ikuti atau tunggu (termasuk undangan). Item = kartu + `me` |
| GET | `/lobbies/:id/messages` | U | FR-22 (S) | Belum dibuat |
| POST | `/lobbies/:id/messages` | U | FR-22 (S) | Belum dibuat |
| GET | `/me/recommendations` | U | FR-41 (C) | Belum dibuat |

### Bentuk data

Kartu (`GET /lobbies`):

```json
{ "id": "...", "teamName": "...", "status": "OPEN", "slots": 3, "filledSlots": 1,
  "openRoles": ["Frontend", "UI/UX"], "createdAt": "...",
  "kegiatan": { "id": "...", "title": "...", "deadline": "..." },
  "host": { "id": "...", "name": "...", "avatarUrl": null, "faculty": null, "studyProgram": null } }
```

Detail (`GET /lobbies/:id`): kolom kartu (tanpa `host`) ditambah `hostId`, `rolesNeeded`, `updatedAt`, dan:

- `status`: `OPEN`, `READY`, `FULL`, `LOCKED`, `DISBANDED`
- `members`: `[{ userId, name, avatarUrl, faculty, studyProgram, role, ready, isHost, email? }]` (yang sudah diterima). `email` hanya terisi bila pemanggil juga anggota yang sudah diterima
- `me`: `null`, atau `{ isHost, status, origin, role, reason }`. `status`: `PENDING`, `ACCEPTED`, `REJECTED`, `KICKED`, `LEFT`, `EXPIRED`. `origin`: `HOST`, `REQUEST`, `INVITE`. `reason` berisi alasan tolak
- Hanya untuk host: `inviteCode`, dan `pending`: `[{ userId, name, ..., role, origin, note }]`

Tombol di FE: `me.status = PENDING` dan `origin = INVITE` berarti tampilkan Terima/Tolak; tombol Siap aktif bila `status` `READY` atau `FULL` dan `me.status = ACCEPTED`; tombol Kunci hanya untuk host saat semua anggota Siap.

## Tab Participants

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| GET | `/kegiatan/:id/participants` | U | FR-54 | `status` (`LOOKING`, `SOLO`, `HAS_TEAM`), `skill` (persis, cocok dengan `skills` atau `specialties`), `facultyId`, `page`, `limit`. Hanya lomba yang tayang |
| PUT | `/kegiatan/:id/participation` | U | FR-59 | `{ status: "LOOKING" \| "SOLO" }`. Balasan `{ kegiatanId, status }` |
| DELETE | `/kegiatan/:id/participation` | U | FR-59 | `204` |

Item daftar: `{ userId, name, avatarUrl, angkatan, faculty, status, skills, specialties, interests }`. `status` `HAS_TEAM` dihitung dari lobby terkunci dan tidak bisa dipilih manual.

### Error khusus lobby

- `403 PROFILE_INCOMPLETE`: role utama belum diisi.
- `403 QUOTA_EXCEEDED`: batas lobby aktif milik sendiri tercapai.
- `409 CONFLICT`: lobby penuh/terkunci/bubar, role sudah terisi, sudah punya tim untuk lomba itu, atau (saat host menerima) peminta sudah mencapai batas. Tampilkan `message`, lalu muat ulang detail.

### Polling

Panggil `GET /lobbies/:id` tiap 3-5 detik dengan `fetch` biasa. Browser mengurus `ETag` sendiri. **Jangan memasang header `If-None-Match` secara manual**: `fetch` lalu menambahkan `Cache-Control: no-cache` dan server selalu membalas data penuh.

## Mentoring (Sesi Mentoring, PRD v0.11)

Pembelian dibuka untuk semua pengguna. Satu pengguna hanya punya satu Sesi Mentoring aktif. Satu sesi 60 menit; satu paket berisi dua sesi (ide dan review).

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| POST | `/mentor-applications` | - / U | FR-23, 50 | Formulir multipart (lihat di bawah). Tanpa login, atau dengan login bagi mahasiswa UPNVJ (pengajuan terhubung ke akun). `201` `{ id, status: "PENDING" }`. Satu pengajuan menunggu per email. Berkas: `photo` (JPG/PNG, maks. 2 MB), `cv` (PDF, maks. 5 MB), `proof` (PDF, maks. 5 MB). Rate limit 60 per menit |
| GET | `/mentors` | - | FR-24 | Hanya mentor yang sudah lengkap (topik, lomba, kuota, slot). Filter `kegiatanId`, `tier`. Kartu berisi harga, `availability` (`TERSEDIA`, `PENUH`, `JEDA`), `freeThisWeek`, `teamsGuided` |
| GET | `/mentors/:id` | - | FR-75 | Profil lengkap: `topics`, `reason`, `competitions`, `freeSlots` |
| GET | `/mentors/:id/photo` | - | FR-24 | Foto mentor (JPG/PNG) dari berkas `PHOTO` pengajuan yang sudah disetujui. `404` bila belum ada. Ini URL yang dipakai sebagai `avatarUrl` saat ACC |
| GET | `/mentors/me` | M | FR-84 | Dashboard: `cards`, `requests`, `schedule`, `payouts`, `checklist`, `hasDefaultMeetUrl` |
| PUT | `/mentors/me/availability` | M | FR-73 | `{ weeklyQuota?, paused? }`, kuota 0 sampai 50. `paused` menutup penerimaan permintaan |
| PATCH | `/mentors/me/profile` | M | FR-84 | `{ company?, jobRole? }`, maks. 100 karakter. Isian kosong dikosongkan (null). Nilai awal diambil dari pengajuan saat ACC |
| PUT | `/mentors/me/topics` | M | FR-81 | `{ topic1: { key, note? }, topic2: { key, note? } }`. Key: `KENALAN_BRAINSTORM`, `REVIEW_PROPOSAL`, `REVIEW_DECK`, `REVIEW_DESAIN`, `LATIHAN_PRESENTASI`, `KONSULTASI_BEBAS` |
| PUT | `/mentors/me/competitions` | M | FR-65 | `{ kegiatanIds }` menggantikan daftar lomba yang dikuasai |
| POST | `/mentors/me/slots` | M | FR-80 | `{ startsAt }`. Slot otomatis 60 menit; harus di masa depan |
| DELETE | `/mentors/me/slots/:id` | M | FR-80 | `204`. `409` bila sudah dipesan |
| POST | `/mentor-sessions/:id/accept` | M | FR-80 | `{ meetUrl? }`. Permintaan menjadi `TERKONFIRMASI` |
| POST | `/mentor-sessions/:id/propose` | M | FR-80 | `{ slotId }` usulan waktu lain dari slot kosong. Batas respons 24 jam |
| POST | `/mentor-sessions/:id/cancel` | M | FR-80 | `204`. Jatah sesi kembali ke pembeli |
| POST | `/mentor-sessions/:id/complete` | M | FR-32, 67 | `{ attended }` setelah jadwal lewat. `SELESAI` atau `HANGUS`. Honor tetap dihitung. Sesi yang tidak ditandai 48 jam setelah jadwal otomatis `SELESAI` (FR-32) |
| PUT | `/mentor-sessions/:id/meet-url` | M | FR-26, 84 | `{ meetUrl }` mengisi atau mengganti link meeting sesi `TERKONFIRMASI` yang belum lewat. Pembeli dapat notifikasi. `409` untuk status lain |
| POST | `/mentor-sessions/:id/generate-meet` | M | FR-26 | Buat event di Google Calendar mentor dengan link Meet untuk sesi `TERKONFIRMASI`. `{ meetUrl, slot, reused }`. `409 CALENDAR_NOT_CONNECTED` / `CALENDAR_RECONNECT`, `502 CALENDAR_FAILED` |
| GET | `/auth/google/calendar` | M | FR-26 | Redirect ke izin Google (`calendar.events`, offline). `?returnTo=/mentor`. Callback `/auth/google/calendar/callback` kembali ke web dengan `?calendar=connected` |
| DELETE | `/mentors/me/calendar` | M | FR-26 | `204`. Putus sambungan Calendar dan cabut token |
| POST | `/mentorings` | U | FR-25, 82 | `{ mentorId, lobbyId? }`. `201` `{ id, status: "PENDING_PAYMENT", price, tier, orderId, paymentUrl, discount, amount }`. Membuat transaksi `PENDING` yang tertaut ke paket. Kupon Champion dipakai otomatis bila ada (`discount`, `amount` = harga − kupon). `409` bila masih ada Sesi Mentoring aktif. Harga mengikuti tier |
| GET | `/mentorings` | U | FR-25 | Paket saya beserta sesinya |
| GET | `/mentorings/:id` | U (pembeli) atau A | FR-26, 83 | Paket, sesi, `meetUrl` setelah terkonfirmasi, dan catatan |
| PUT | `/mentorings/:id/note` | U (pembeli) | FR-83 | `{ note }` sticky note untuk mentor. Terkunci setelah kedua sesi selesai |
| POST | `/mentorings/:id/sessions` | U (pembeli) | FR-80, 73 | `{ stage: "IDE" | "REVIEW", slotId }`. Sesi 2 hanya setelah sesi 1. Kuota minggu mentor dicek |
| POST | `/mentoring-sessions/:id/proposal` | U (pembeli) | FR-80 | `{ accept }`. Terima memindahkan sesi ke slot usulan; tolak mengosongkan slot |
| POST | `/mentoring-sessions/:id/withdraw` | U (pembeli) | FR-80 | `204`. Hanya sebelum terkonfirmasi |
| POST | `/mentoring-sessions/:id/review` | U (pembeli) | FR-27 | `{ rating 1-5, review? }`. Hanya setelah sesi `SELESAI`, sekali |
| GET | `/me/sessions` | U | FR-26 | Sesi dari paket yang saya beli, dengan `meetUrl` |
| GET | `/admin/mentor-payouts` | A | FR-67 | Rekap honor mingguan (Jumat sampai Kamis). Filter `status` |
| POST | `/admin/mentor-payouts/:id/paid` | A | FR-67 | Menandai rekap sudah ditransfer di luar aplikasi |
| POST | `/admin/mentorings/:id/activate` | A | FR-25 | **Cadangan**: mengaktifkan paket tanpa pembayaran. Jalur utama adalah webhook `PAID` (lihat `POST /mentorings`) |

## Membership dan pembayaran

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| GET | `/plans` | - | FR-29 | |
| POST | `/checkout` | U | FR-30 | Buat transaksi PENDING, kembalikan URL bayar |
| POST | `/webhooks/payment` | - | FR-31, NFR-3 | Raw body; verifikasi signature; idempoten lewat `WebhookEvent.eventKey` |
| GET | `/transactions/:orderId` | U | FR-33 | Status dari server |
| GET | `/me/transactions` | U | FR-34 | |
| GET | `/me/notifications` | U | FR-55 | Berhalaman, dengan `meta.unread`. Notifikasi: permintaan gabung baru, diterima, ditolak (dengan alasan), kedaluwarsa, undangan, mentor baru dibooking, paket aktif, hasil laporan, pengingat deadline H-3 (FR-39, sekali per lomba) |
| POST | `/me/notifications/:id/read` | U | FR-55 | `204` |
| POST | `/me/notifications/read-all` | U | FR-55 | `204` |
| GET | `/me/competitions` | U | FR-60 | Lomba Saya: tim terkunci. `tab` `BERJALAN` atau `SELESAI` (mengikuti tanggal pengumuman). Berisi laporan tim |
| GET | `/kegiatan/:id/participants` | U | FR-54 | Lihat bagian Lobby |

## Pengajuan lomba (FR-78)

Publik mengajukan lomba tanpa akun. Lomba baru tayang setelah admin menyetujui. Desain lengkap: [superpowers/specs/2026-12-08-pengajuan-lomba-design.md](superpowers/specs/2026-12-08-pengajuan-lomba-design.md).

| Method | Path | Auth | Body / catatan |
|---|---|---|---|
| POST | `/submissions` | - | Multipart: `data` (JSON formulir), `captchaToken` (Turnstile), `poster` (opsional, JPG/PNG maks. 2 MB). `201` `{ id, status: "MENUNGGU_KONFIRMASI_EMAIL" }`. Batas 10 per IP per jam, 3 per email kerja per 24 jam (`429`) |
| GET | `/submissions/confirm/:token` | - | Konfirmasi email (berlaku 24 jam). `200`, `410` bila kedaluwarsa, `404` bila tidak dikenal |
| GET | `/submissions/resubmit/:token` | - | Data pengajuan lama untuk form ajukan ulang (berlaku 30 hari). Tidak memuat isi poster, hanya `hasPoster` |
| POST | `/submissions/resubmit/:token` | - | Sama seperti `POST /submissions`. Tautan hangus setelah dipakai |
| GET | `/kegiatan/:id/poster` | - | Poster lomba hasil pengajuan yang sudah tayang. `404` selain itu |

Kolom `data`: identitas (`firstName`, `lastName`, `company`, `organization?`, `workEmail`, `phone`), lomba (`title`, `organizer`, `tingkat`, `description`, `registrationOpenAt`, `announcementAt`, `timeline?`, `instagramUrl?`), dan `tracks` (1 sampai 10 cabang, masing-masing `name`, `requirements`, `minMembers`, `maxMembers`, `mode`, `region?` wajib bila bukan `ONLINE`, `deadline`, `registerUrl`, dan kolom opsional). Email disimpan huruf kecil; email gratis (gmail, yahoo, dan seterusnya) ditolak.

| Method | Path | Auth | Body / catatan |
|---|---|---|---|
| GET | `/admin/submissions` | A | Hanya yang sudah dikonfirmasi. Filter `status` (`MENUNGGU`, `DISETUJUI`, `DITOLAK`), `q`, `page`, `limit` |
| GET | `/admin/submissions/:id` | A | Detail, termasuk `tracks` dan `similar` (lomba yang judulnya memuat judul pengajuan, atau memakai tautan pendaftaran yang sama). IP tidak ikut |
| POST | `/admin/submissions/:id/approve` | A | `{ categoryId }` wajib. Membuat lomba `published` beserta cabangnya. `409` bila sudah diproses atau belum dikonfirmasi, atau bila data belum lengkap menurut FR-45 |
| POST | `/admin/submissions/:id/reject` | A | `{ reason }` 3-200 karakter, wajib. Mengirim tautan ajukan ulang ke email pengaju |

Email dikirim lewat Brevo bila `BREVO_API_KEY` terisi, dengan pengirim dari `MAIL_FROM` (alamat harus sudah diverifikasi di Brevo). Tanpa kunci, pesan hanya dicatat di log. Tautan di email memakai `WEB_ORIGIN`: `/submit/konfirmasi/:token`, `/submit/ajukan-ulang/:token`, dan `/kegiatan/:id`.

## Admin

| Method | Path | Auth | FR | Catatan |
|---|---|---|---|---|
| GET | `/admin/overview` | A | FR-36, 37 | Ringkasan Panel Admin: jumlah pengajuan mentor dan hasil lomba yang menunggu, transaksi gagal 24 jam, lomba aktif, daftar "Perlu tindakan", dan pembayaran berhasil bulan ini per paket |
| GET | `/admin/mentor-applications` | A | FR-36 | Berhalaman, filter `status` (`PENDING`, `APPROVED`, `REJECTED`) dan `q` (nama atau email). `files` menandai berkas yang ada |
| GET | `/admin/mentor-applications/:id` | A | FR-36 | Detail pengajuan |
| GET | `/admin/mentor-applications/:id/files/:kind` | A | FR-36 | Unduh berkas: `photo`, `cv`, atau `proof`. Berkas tidak pernah dilayani publik |
| GET | `/admin/mentors` | A | FR-70 | Berhalaman, filter `tier`, `active` (`true`/`false`), dan `q` (nama atau email). Memuat `price` per tier |
| PATCH | `/admin/mentors/:id` | A | FR-70, 71 | `{ tier?, weeklyQuota?, reason?, active?, note? }`. Harga tetap per tier (Buddy 60.000, Ace 80.000, Veteran 110.000); tidak ada field harga. `active: false` wajib `note` (3-200 karakter, dicatat di log server); mentor nonaktif hilang dari direktori |
| POST | `/admin/mentor-applications/:id/approve` | A | FR-36, 70 | `{ tier, weeklyQuota }` wajib. Pengajuan yang sudah diproses dijawab `409`. Bila akun dengan email yang sama sudah ada, peran MENTOR dan `Mentor` dibuat sekarang; akun luar kampus menjadi mentor saat pertama kali login |
| POST | `/admin/mentor-applications/:id/reject` | A | FR-36 | `{ reason }` wajib, 3-200 karakter. Disimpan sebagai `reviewNote` |
| GET | `/admin/team-reports` | A | FR-64 | Laporan tim. Filter `status`, `kind`, dan `q` (nama tim atau lomba) |
| POST | `/admin/team-reports/:id/approve` | A | FR-64 | Hanya hasil akhir yang menunggu. Peserta tim diberi tahu. Prestasi tampil di profil |
| POST | `/admin/team-reports/:id/reject` | A | FR-64 | `{ reason }` wajib. Tim boleh melapor ulang |
| GET | `/admin/users` | A | RBAC | Berhalaman, filter `role` dan `q`. Memuat peran, tier mentor, tim yang di-host, dan paket aktif. Akun terhapus tidak ikut |
| PUT | `/admin/users/:id/admin` | A | RBAC | `{ admin: boolean }`. Memberi atau mencabut peran ADMIN; tidak bisa untuk akun sendiri |
| GET | `/admin/transactions` | A | FR-37 | Hanya baca. Berhalaman, filter `status` dan `q` (no. transaksi, nama, email). Pending lebih dari 24 jam ditandai Kedaluwarsa lebih dulu. Memuat `lastWebhookAt` |
| GET | `/admin/transactions/:orderId` | A | FR-37 | Detail transaksi, kupon Champion bila ada, dan semua webhook yang diterima |

`GET /admin/kegiatan` juga menerima `status` (`AKTIF`, `DRAF`, `SELESAI`) dan mengirim `meta.counts` (jumlah per jenis). `GET /admin/mentor-payouts` memuat `mentorTier` dan `sessionCount`.

### Formulir pendaftaran mentor

Nama field sama dengan form FE (`apply-mentor/validation.ts`). Field berulang (`fields`) dikirim sebagai kunci berulang.

| Field | Aturan |
|---|---|
| `status` | `upnvj`, `other`, atau `working` |
| `nim`, `campusEmail` | Wajib bila `upnvj`: NIM 8-15 angka; email `@mahasiswa.upnvj.ac.id` |
| `campusName`, `semester` | Wajib bila `other`: nama kampus minimal 3 karakter; semester 1-14 |
| `company`, `jobRole` | Wajib bila `working`: minimal 2 karakter |
| `fullName` | Minimal 2 karakter |
| `email` | Email Google yang dipakai login setelah disetujui |
| `whatsapp` | Nomor Indonesia (`08…`, `628…`, `+628…`) atau internasional berawalan `+` |
| `gender` | Opsional |
| `fields` | 1-7 bidang |
| `motivation` | Minimal 50, maks. 1000 karakter |
| `achievements` | Minimal 10, maks. 1000 karakter |
| `proofLink` | Tautan `http`/`https`. Boleh menggantikan berkas bukti dan CV (dipakai juga sebagai portofolio) |
| `consent` | Harus `true` |

Sejak PRD v0.12 form tidak lagi meminta jadwal (`availability`, `days`, `timeSlot`) dan link video call (`meetUrl`). Jadwal diatur mentor di Dashboard Mentor (FR-73), dan link meeting diisi per sesi saat mentor menerima permintaan (FR-80). Field lama yang masih dikirim klien diabaikan.

Jenis berkas dicek dari isinya (tanda awal PDF, PNG, atau JPEG), bukan dari nama atau tipe yang dikirim klien. Berkas disimpan di Postgres (tabel `MentorFile`, kolom BYTEA), jadi tetap ada setelah deploy ulang. CV dan bukti tidak pernah dilayani publik; hanya admin yang bisa mengunduh lewat route admin. Foto (`photo`) dilayani publik lewat `GET /mentors/:id/photo`, dan hanya setelah pengajuannya disetujui.

## Catatan implementasi

- Kuota (bookmark, lobby aktif, sesi per periode) dibaca dari `Plan`, tidak ditulis di kode.
- Akun Free dihitung memakai plan `FREE`; Pro aktif bila `Subscription.endsAt > now`.
- Transaksi Sesi Mentoring punya `mentoringId` dan tanpa `planId`. Di riwayat dan admin, `jenis` bernilai `SESI_MENTORING` untuk pembelian ini. Webhook `PAID` mengaktifkan paket dan menandai kupon terpakai. Webhook `FAILED` atau `EXPIRED` membatalkan paket (`DIBATALKAN`) dan melepas kupon. Pembelian yang tidak dibayar 24 jam ikut dibatalkan saat sapuan kedaluwarsa berjalan.
- Semua aksi lobby memakai transaksi dengan kunci baris pada `Lobby`, lalu `User` untuk cek kuota (NFR-6).
- Webhook dipasang sebelum `express.json()` agar raw body tersedia untuk signature.
- `returnTo` pada login hanya menerima path internal (cegah open redirect).
