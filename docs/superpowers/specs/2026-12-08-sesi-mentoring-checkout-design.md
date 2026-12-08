# Checkout Sesi Mentoring: desain

Tanggal: 8 Desember 2026
Dasar: PRD Veteran Achieve v0.11, FR-25, FR-30 sampai FR-32, FR-34, FR-37, FR-66, FR-72, FR-82.

## Tujuan

Pembelian Sesi Mentoring membuat transaksi pembayaran. Paket Sesi Mentoring aktif hanya setelah webhook menyatakan pembayaran Berhasil. Kupon Champion dipakai saat checkout dan potongannya tercatat.

## Di luar cakupan

- Saldo Vallet: pembayaran sebagian dengan saldo, refund, dan tarik saldo (FR-88, FR-89).
- Refund dan pembatalan oleh mentor (FR-28, FR-77, FR-86).
- Integrasi Midtrans atau Xendit.
- Perubahan frontend. Respons API ditambah field baru tanpa mengubah field lama, jadi frontend yang ada tetap jalan. Frontend perlu diarahkan ke `paymentUrl` dalam pekerjaan terpisah.

## Pendekatan

Dipilih: **Transaction ditautkan ke Mentoring.** Pembelian Sesi Mentoring membuat `Transaction` dengan `mentoringId`. Webhook yang sudah ada dipakai ulang dan mendapat satu cabang baru.

Alternatif yang ditolak:
- **Tabel pembayaran terpisah untuk Sesi Mentoring.** Riwayat (FR-34) dan admin (FR-37) harus menggabungkan dua sumber, dan kodenya lebih banyak.
- **Menyimpan `orderId` langsung di `Mentoring`.** Webhook tidak punya tempat yang sama dengan paket, dan FR-34 serta FR-37 harus dibuat ulang.

## Perubahan data

- `Transaction`:
  - `planId` menjadi opsional, karena transaksi Sesi Mentoring tidak punya paket.
  - Kolom baru `mentoringId String? @unique`, relasi ke `Mentoring`.
  - Kolom baru `discount Int @default(0)`, nilai potongan kupon dalam rupiah.
- `MentoringCoupon`:
  - Kolom baru `usedByTransactionId String? @unique`, menandai kupon yang sedang dipesan oleh transaksi. Diisi saat checkout, dilepas saat transaksi gagal atau kedaluwarsa, dan `usedAt` diisi saat transaksi Berhasil.
- Relasi `Transaction` dan `MentoringCoupon` sekarang punya dua jalur, jadi keduanya diberi nama: `"CouponSource"` untuk `sourceTransactionId` dan `"CouponUsedBy"` untuk `usedByTransactionId`.
- `MentoringStatus`: tambah nilai `DIBATALKAN`. Pembelian yang gagal atau kedaluwarsa diberi status ini, bukan dihapus, supaya jejaknya tetap ada.
- Migrasi ditulis dengan `prisma migrate diff`, lalu ditinjau. Migrasi belum dijalankan ke `neondb`.

## Alur

### 1. `POST /mentorings` (checkout)

Body tetap: `{ mentorId, lobbyId? }`. Di dalam satu transaksi database:
1. Kunci baris pengguna, lalu cek pembelian aktif. Pembelian dengan status `PENDING_PAYMENT` atau `ACTIVE` memblokir (FR-82, 409).
2. Cek lomba konteks dan mentor, serta kuota mingguan, seperti sekarang.
3. Harga = harga tier (FR-66), dicatat di `Mentoring.price`.
4. Pilih kupon Champion milik pengguna yang `usedAt` kosong, `usedByTransactionId` kosong, dan `expiresAt` belum lewat. Pilih yang paling cepat kedaluwarsa.
5. `discount` = min(nilai kupon, harga − 1). Dengan begitu `amount` tidak pernah nol. Gratis hanya bisa lewat saldo Vallet, yang belum dibangun.
6. Buat `Mentoring` dengan status `PENDING_PAYMENT`, lalu `Transaction` `PENDING` dengan `mentoringId`, `amount`, `discount`, dan `paymentUrl` ke halaman simulasi. Kupon yang dipilih diberi `usedByTransactionId`.

Respons 201 menambah field `orderId`, `paymentUrl`, `discount`, dan `amount`. Field lama tetap ada.

### 2. Webhook (`processWebhook`, cabang baru)

Setelah verifikasi tanda tangan, cek nominal, dan cek idempotensi lewat `WebhookEvent` seperti sekarang:
- Jika `trx.mentoringId` kosong, alur paket tidak berubah.
- Jika ada, dan transaksi berpindah dari `PENDING`:
  - `PAID`: `Mentoring` dengan status `PENDING_PAYMENT` menjadi `ACTIVE`, dengan `activatedAt` = sekarang dan `messageDeadline` = sekarang + 30 hari. Kupon yang dipakai diberi `usedAt`. Notifikasi ke pembeli (`MENTORING_ACTIVE`) dan mentor (`MENTORING_PURCHASED`). Tidak ada `Subscription`.
  - `FAILED` atau `EXPIRED`: `Mentoring` `PENDING_PAYMENT` menjadi `DIBATALKAN`, dan kupon dilepas (`usedByTransactionId` = null).
- Jika admin sudah mengaktifkan lebih dulu, pembaruan `Mentoring` tidak mengubah apa-apa, dan webhook tetap dicatat.

### 3. Kedaluwarsa (sapuan)

`expireStale` di `services/mentoring.ts` ditambah langkah sapuan:
- Transaksi `PENDING` yang lebih dari 24 jam menjadi `EXPIRED`.
- `Mentoring` `PENDING_PAYMENT` yang transaksinya `FAILED` atau `EXPIRED` menjadi `DIBATALKAN`, dan kupon dilepas.

Sapuan ini dipanggil dari semua tempat `expireStale` dipanggil sekarang, termasuk di awal `purchase`. Dengan begitu pembeli yang tidak jadi bayar tidak terkunci selamanya.

### 4. Riwayat, status, dan admin

- `GET /membership/transactions` dan `GET /membership/transactions/:orderId`: `plan` bisa kosong. Tambah field `jenis`: `SESI_MENTORING` atau kode paket. Tambah `discount`.
- Admin (`/admin/transactions`, `/admin/transactions/:orderId`): sama. Pesan notifikasi transaksi gagal memakai "Sesi Mentoring" bila paket kosong.
- `POST /admin/mentorings/:id/activate` tetap ada sebagai cadangan, dan dicatat di `docs/api.md`.

## Keputusan saya (bisa diubah)

- `DIBATALKAN` sebagai nilai enum baru, bukan menghapus baris.
- Harga `Mentoring` tetap harga tier. Potongan kupon disimpan di `Transaction.discount`.
- Kupon dipilih otomatis, yang paling cepat kedaluwarsa dulu.
- Dengan harga tier terendah Rp60.000 dan kupon Rp50.000, `discount` tidak pernah menyentuh batas harga. Batas `harga − 1` tetap dijaga untuk jaga-jaga.

## Pengujian

- Checkout membuat `Mentoring` dan `Transaction` dengan benar, dan kupon terpesan.
- Kupon tidak bisa dipakai dua kali, baik oleh dua checkout berurutan maupun oleh pembelian aktif yang sudah ada.
- Webhook `settlement` mengaktifkan Sesi Mentoring dan menandai kupon terpakai.
- Webhook `deny` membatalkan Sesi Mentoring dan melepas kupon.
- Webhook yang sama dikirim dua kali tidak mengubah apa-apa (idempoten).
- Sapuan kedaluwarsa membatalkan pembelian yang tidak dibayar dan melepas kupon.
- Tes memakai `TEST_DATABASE_URL` dengan Postgres lokal. `DATABASE_URL` di `.env` menunjuk ke Neon, jadi tidak dipakai untuk tes.

## Yang tetap berlaku

Tes yang ada (`sesi-mentoring.test.ts`, `membership.test.ts`) harus tetap lulus. Aktivasi admin dan pembelian tanpa pembayaran tetap bekerja sebagai cadangan.
