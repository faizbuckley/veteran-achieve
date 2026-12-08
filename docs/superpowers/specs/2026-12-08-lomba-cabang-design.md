# Multi-cabang lomba: desain (BE dulu)

Tanggal: 8 Desember 2026
Dasar: PRD Veteran Achieve v0.11, FR-79 (Must), FR-12, FR-13, FR-45. Disetujui: pendekatan B (BE dulu, frontend menyusul).

## Tujuan

Satu lomba bisa punya beberapa cabang. Setiap cabang punya batas anggota tim sendiri. Lobby selalu melekat ke satu cabang, karena tim mendaftar ke satu cabang (FR-79).

## Di luar cakupan (B)

- Frontend: form admin "Tambah cabang", chip cabang di kartu lomba, dan pemilih cabang saat membuat lobby.
- Format, wilayah, dan deadline per cabang tetap di `Kegiatan`. Dipindah ke cabang setelah frontend siap.
- Tab Participants, Lomba Saya, laporan hasil, dan mentor per lomba tetap melekat ke `Kegiatan`. Dipindah ke cabang setelah frontend siap.

## Pendekatan

Dipilih: **tabel `KegiatanTrack` + `Lobby.trackId`.** Setiap lomba LOMBA mendapat satu cabang default yang namanya sama dengan lomba (FR-79: lomba tanpa cabang cukup punya satu cabang dengan nama yang sama). Lobby lama ditautkan ke cabang default lomba masing-masing.

Alternatif yang ditolak:
- **Kolom teks `cabang` di `Lobby`.** Tidak ternormalisasi, admin tidak bisa mengelola cabang, dan tidak memenuhi FR-79.
- **Semua pindah ke cabang sekaligus, termasuk format dan deadline.** Terlalu besar untuk demo besok, dan memerlukan perubahan frontend.

## Perubahan data

- `KegiatanTrack`:
  - `id`, `kegiatanId` (cascade), `name` (unik per lomba), `category?`, `description`, `minMembers`, `maxMembers`, `slotTim?`, `fee`, `prizePool?`, `guidebookUrl?`, `createdAt`.
- `Lobby.trackId`: wajib, relasi ke `KegiatanTrack`, `onDelete: Restrict`.
- `Kegiatan.teamSizeMin` dan `teamSizeMax` tetap ada, sebagai sumber cabang default. Kalau lomba punya satu cabang, nilainya disinkronkan saat lomba diubah.

## Migrasi

1. Buat tabel `KegiatanTrack`.
2. Untuk setiap lomba `LOMBA`, buat satu cabang default: nama = judul lomba, `minMembers` = `COALESCE(teamSizeMin, 2)`, `maxMembers` = `COALESCE(teamSizeMax, 2)`, dan biaya, hadiah, serta guidebook diambil dari lomba.
3. Isi `Lobby.trackId` dari cabang default lomba induknya, lalu jadikan `NOT NULL`. Kalau ada lobby yang tidak punya cabang, migrasi gagal dan tidak mengubah data.

Migrasi diuji di database scratch yang sudah berisi data sebelum migrasi dijalankan.

## Perilaku

- **Lomba baru (admin):** otomatis punya satu cabang default.
- **Ubah lomba (admin):** kalau lomba hanya punya satu cabang, `minMembers` dan `maxMembers` cabang itu ikut diperbarui dari `teamSizeMin` dan `teamSizeMax`.
- **Buat lobby:**
  - `trackId` opsional. Kalau lomba punya satu cabang, otomatis dipakai.
  - Kalau lomba punya lebih dari satu cabang, `trackId` wajib. Tanpa itu, balasannya 400.
  - `trackId` harus milik lomba yang sama, kalau tidak 400.
  - Jumlah slot dibatasi `maxMembers` cabang, bukan lagi `teamSizeMax` lomba.
  - Kalau lomba belum punya cabang (data lama atau tes), cabang default dibuat saat lobby pertama dibuat.
- **Keputusan tim (`LANJUT`) dan status lobby (`READY`):** minimal anggota diambil dari `minMembers` cabang.
- **Daftar lobby:** filter `trackId` opsional. Setiap lobby menampilkan `track` berisi `id` dan `name`.
- **Detail lomba (publik):** menampilkan daftar `tracks`.
- **Admin cabang:**
  - `GET /admin/kegiatan/:id/tracks`
  - `POST /admin/kegiatan/:id/tracks`
  - `PATCH /admin/kegiatan/:id/tracks/:trackId`
  - `DELETE /admin/kegiatan/:id/tracks/:trackId`, ditolak 409 kalau cabang sudah punya lobby.
  - Hanya untuk lomba `LOMBA` dengan `tipePeserta` `TIM`.
- Validasi cabang: `name` 1 sampai 80 karakter, `minMembers` dan `maxMembers` 1 sampai 10 (FR-45), `minMembers` tidak lebih besar dari `maxMembers`, `fee` dan `prizePool` tidak negatif, `guidebookUrl` berupa URL http atau https.

## Keputusan saya (bisa diubah)

- Cabang default mengikuti nama lomba, dan namanya tidak ikut berubah saat judul lomba diubah.
- Cabang yang dibuat admin tidak otomatis menyinkronkan batas anggota. Hanya cabang default yang disinkronkan.
- Lobby yang sudah ada tidak pindah cabang otomatis saat admin menambah cabang baru.

## Pengujian

- Lobby otomatis memakai cabang tunggal.
- Lomba dengan beberapa cabang menolak lobby tanpa `trackId`.
- Slot dibatasi `maxMembers` cabang yang dipilih.
- `LANJUT` memakai `minMembers` cabang.
- Filter daftar lobby berdasarkan `trackId`.
- Hapus cabang yang punya lobby ditolak 409.
- Migrasi backfill di database scratch.
- Tes lama tetap lulus.
