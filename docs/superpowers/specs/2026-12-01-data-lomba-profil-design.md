# Desain: Data Lomba dan Profil (PRD v0.9)

Tanggal: 1 Desember 2026. Disetujui japs (BE). Sumber: PRD v0.9 FR-3, FR-5, FR-6, FR-8, FR-45.

## Tujuan dan alasan

API lomba dan profil masih mengikuti PRD v0.5. FE akan membangun Beranda, detail lomba, panel admin, dan profil, jadi bentuk datanya harus mengikuti v0.9 sebelum dipakai. Demo 9 Desember 2026.

## Cakupan

Masuk: kolom baru lomba dan profil, validasi server, filter wilayah, seed, tes, `docs/api.md`.

Tidak masuk (modul lain):

| Hal | Dikerjakan di |
|---|---|
| Kontak anggota, jumlah peserta lomba, tab Participants | Revisi lobby dan Participants |
| Upload CV | Pendaftaran mentor dan upload file |
| Riwayat dan prestasi terverifikasi (kolom `history` tetap dipakai dulu) | Lomba Saya dan Lapor Hasil |
| Rookie/Contender/Champion, pembayaran, booking mentoring | Terakhir |

Anti-tujuan: data lama di database hilang; endpoint yang sudah dipakai FE (login) berubah.

## Pendekatan

| Pendekatan | Untung rugi |
|---|---|
| **Dipilih:** kolom baru di `Kegiatan` dan `SkillProfile`; timeline, proyek, dan sertifikat sebagai JSON | Satu migrasi kecil, tanpa join baru; isinya tidak bisa difilter, dan memang tidak perlu |
| Tabel terpisah untuk timeline, proyek, sertifikat | Bisa difilter dan diurutkan di database, tetapi tiga tabel dan CRUD tambahan tanpa kebutuhan di PRD |

## Lomba

| Kolom API | Tipe | Aturan (hanya `jenis=LOMBA`) |
|---|---|---|
| `registrationOpenAt` | tanggal | wajib; sebelum `deadline` |
| `deadline` | tanggal | sudah ada; tetap berarti tutup pendaftaran |
| `announcementAt` | tanggal | wajib; sesudah `deadline` |
| `teamSizeMin` | angka | wajib bila `TIM`; 2 sampai `teamSizeMax`; `null` bila `INDIVIDU` |
| `teamSizeMax` | angka | sudah ada |
| `region` | `JABODETABEK`, `JAWA`, `LUAR_JAWA` | wajib bila mode `OFFLINE` atau `HYBRID`; `null` bila `ONLINE` |
| `requirements` | teks, maks. 2000 | wajib (syarat peserta) |
| `timeline` | daftar `{ label, date }`, maks. 10 | boleh kosong; label 2-80 karakter |
| `guidebookUrl` | URL http/https | boleh kosong |
| `prizePool` | angka rupiah >= 0 | boleh `null`; menggantikan `prize` (teks) |

- Filter baru di `GET /kegiatan`: `region`.
- Lomba yang belum buka tetap tampil (FR-5: tampil sampai lewat tutup pendaftaran). Lobby boleh dibuat sebelum tanggal buka.
- Kartu daftar memuat tanggal buka, tutup, mode, biaya, dan `prizePool`. Detail menambah syarat, timeline, guidebook, tanggal pengumuman, dan jumlah anggota.
- `region` hanya untuk lomba. Seminar tidak berubah.
- `teamSizeMin` belum mengubah aturan lobby; itu bagian revisi lobby (FR-18).

## Profil

| Kolom API | Aturan |
|---|---|
| `specialties` | maks. 20, tiap item 1-40 karakter, kembar dibuang (aturan sama dengan `skills`) |
| `interests` | sama dengan `skills` |
| `projects` | maks. 10 `{ title, url }`; `title` 2-100 karakter; `url` http/https atau `null` |
| `certificates` | bentuk dan aturan sama dengan `projects` |
| `angkatan` | 2023 sampai 2026, atau `null` |

- Kolom profil baru ikut aturan lama: `mainRole` wajib saat pertama kali mengisi data skill.
- `GET /me` dan `GET /users/:id` menampilkan kolom baru. Pencarian `GET /users` tidak berubah.
- Hapus akun sudah menghapus `SkillProfile`, jadi kolom baru ikut terhapus.

## Data lama

Kolom baru boleh `NULL` atau kosong di database; kewajiban dijaga di validasi (zod). Isi `prize` lama tidak dipindahkan karena teks bebas tidak bisa diubah ke angka dengan aman; satu-satunya data saat ini adalah seed, yang diperbarui. `PATCH` lomba lama harus melengkapi kolom wajib yang kosong. `angkatan` lama di luar 2023-2026 tetap tersimpan sampai pengguna mengubahnya.

## Diserahkan ke pelaksana

Nama migrasi, susunan kode validasi, dan isi data seed.
