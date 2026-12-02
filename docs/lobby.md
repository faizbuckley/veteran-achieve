# Aturan Lobby Tim

Acuan untuk BE, FE, dan QA. Sumber: PRD v0.9 FR-12 sampai FR-21, FR-51, FR-54, FR-56, FR-59, NFR-6, NFR-11. Keputusan yang tidak ada di PRD disetujui japs (BE) pada 26 November 2026, dan ditandai "Keputusan BE" di bawah.

## Tujuan

Mahasiswa membentuk tim resmi untuk satu lomba tim: buat atau cari lobby, isi minimal anggota, semua Siap, host mengunci tim.

Di luar cakupan: chat (FR-22, Should), rekomendasi (FR-41, Could), notifikasi (FR-55, Should), kedaluwarsa dan label host jarang merespons (FR-57, Should), WebSocket.

## Status

| Dari | Ke | Pemicu |
|---|---|---|
| `OPEN` | `READY` | Anggota mencapai minimal lomba (`teamSizeMin`, atau 2 bila kosong). Tombol Siap aktif |
| `READY` | `OPEN` | Anggota keluar atau di-kick sehingga jumlahnya di bawah minimal |
| `OPEN` / `READY` | `FULL` | Semua slot terisi; permintaan dan undangan yang menunggu otomatis ditolak |
| `FULL` | `READY` / `OPEN` | Anggota keluar atau di-kick; status Siap semua anggota di-reset |
| `READY` / `FULL` | `LOCKED` | Host mengunci, saat semua anggota sudah Siap. Final, tidak bisa diubah |
| `OPEN` / `READY` / `FULL` | `DISBANDED` | Host membubarkan, lomba lewat deadline, atau host keluar saat sendirian |

"Lobby aktif" berarti `OPEN`, `READY`, atau `FULL`. Status `OPEN`, `READY`, dan `FULL` dihitung dari jumlah anggota yang diterima dan slot (`statusFor`), bukan disimpan terpisah.

## Aturan

1. Hanya lomba `TIM` yang tayang dan belum lewat deadline.
2. Yang boleh membuat atau masuk lobby: akun berperan `PARTICIPANT` dengan role utama terisi (FR-3).
3. Batas lobby aktif diambil dari `Plan.maxActiveLobbies` (Rookie/Free 1, Contender/Pro 5), dihitung sebagai host maupun anggota. Dicek saat membuat, meminta gabung, saat diterima, dan saat masuk lewat tautan.
4. Satu orang hanya boleh punya satu lobby untuk satu lomba (`OPEN`, `READY`, `FULL`, atau `LOCKED`).
5. Jumlah slot 2 sampai `teamSizeMax` lomba. Host menempati satu slot; tiap slot lain punya satu role yang dicari.
6. Permintaan gabung dan undangan memilih salah satu role yang masih kosong. Keduanya tidak mengisi slot sampai diterima.
7. Satu permintaan atau undangan aktif per orang per lobby. Setelah ditolak, keluar, di-kick, atau kedaluwarsa, boleh mengajukan lagi.
8. **Catatan perkenalan (FR-14):** permintaan gabung wajib menyertakan catatan 20 sampai 300 karakter. Catatan tidak boleh memuat kontak pribadi: nomor HP (termasuk format `+62`), kata WhatsApp, Instagram, IG, LINE, atau Telegram, dan akun `@nama`.
9. **Penolakan (FR-15):** host wajib menyertakan alasan singkat (3 sampai 200 karakter). Alasan terlihat oleh pemohon sebagai `me.reason`.
10. **Kontak anggota (FR-15):** email kampus anggota hanya terlihat oleh anggota yang sudah diterima. Pemohon dan orang luar tidak melihatnya. Kontak lain (WhatsApp, dsb.) belum ada di profil, jadi belum ditampilkan.
11. **Kedaluwarsa (FR-56):** permintaan yang belum dijawab host dalam 2 hari menjadi `EXPIRED`. Pemohon boleh mengajukan lagi. Dijalankan saat ada permintaan terkait lobby, tanpa cron.
12. **Siap dan kunci (FR-18):** tombol Siap aktif sejak lobby `READY` atau `FULL`. Semua anggota Siap **tidak** mengunci lobby otomatis. Host yang menekan `lock` saat semua anggota (termasuk host) sudah Siap dan lobby `READY` atau `FULL`.
13. **Tautan undangan (FR-51):** orang yang membuka tautan dan belum login diminta masuk. Setelah login, ia langsung menjadi anggota memilih role kosong, tanpa persetujuan host, selama lobby belum penuh. Tautan tetap hanya menampilkan pratinjau tanpa data anggota.
14. **Host keluar:** status host pindah ke anggota yang paling lama bergabung. Role lama host menjadi slot kosong. Bila sendirian, lobby bubar.
15. Tidak ada batas waktu ready check; host bisa kick anggota yang tidak merespons.
16. Lobby `LOCKED` tidak bisa ditinggalkan, dibubarkan, atau diubah.
17. Kode undangan hanya terlihat oleh host dan bisa dibuat ulang.
18. Hapus akun: keluar dari semua lobby aktif (aturan 14 berlaku), permintaan yang menunggu dibatalkan, dan tanda ikut lomba dihapus. Tim yang sudah `LOCKED` tetap tercatat dengan nama yang dianonimkan.
19. **Tab Participants (FR-54, FR-59):** membuat lobby, meminta gabung, atau masuk lewat tautan menandai pengguna sebagai `LOOKING` (mencari tim). Pengguna juga bisa memilih `SOLO`. Status `HAS_TEAM` dihitung dari lobby `LOCKED` untuk lomba itu dan tidak disimpan.
20. Filter skill mencocokkan `skills` atau `specialties` persis (huruf besar kecil berpengaruh), sesuai isi array di database.

## Keputusan BE

- **Status `READY` dan `EXPIRED` ditambahkan ke enum**, bukan dihitung di query, supaya polling dan filter browse sederhana.
- **Kunci tidak otomatis:** PRD menulis host "bisa" mengunci, jadi tetap manual.
- **Tautan undangan memakai origin `INVITE`** dengan status langsung `ACCEPTED`, supaya asal anggota tetap bisa dibedakan.
- **Status Participants diturunkan**, bukan disimpan, supaya tidak perlu diperbarui di setiap perubahan lobby.
- **Skill dicocokkan persis:** array PostgreSQL tidak bisa dicocokkan tanpa huruf besar kecil tanpa indeks khusus.

## Polling (FR-20)

FE memanggil `GET /api/lobbies/:id` tiap 3-5 detik. Server mengirim `ETag`; bila tidak ada perubahan, jawabannya `304` tanpa body. Interval masih perlu disepakati dengan FE.

## Pendekatan untuk aturan bersamaan (NFR-6)

| Pendekatan | Untung rugi |
|---|---|
| **Dipakai:** transaksi dengan kunci baris (`SELECT ... FOR UPDATE`) pada `Lobby`, lalu `User` | Aturan ditulis berurutan dan mudah dijelaskan; permintaan ke lobby yang sama antre sebentar |
| Isolasi `SERIALIZABLE` dengan coba ulang | Tanpa kunci manual, tetapi butuh logika coba ulang di setiap aksi |
| Kolom versi (optimistic locking) | Tidak menahan antrean, tetapi tidak menjaga kuota yang melibatkan beberapa lobby |

Urutan kunci selalu lobby dulu baru pengguna, supaya tidak terjadi deadlock.

Penutupan lobby yang lewat deadline dan kedaluwarsa permintaan dijalankan saat ada permintaan terkait lobby, tanpa cron.
