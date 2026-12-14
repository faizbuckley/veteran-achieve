// Spesifikasi OpenAPI untuk halaman dokumentasi di /api/docs.
// Daftar ini ditulis manual dari berkas di src/routes/. Kalau ada route baru atau yang berubah,
// perbarui baris di ROWS juga. Skema body belum dirinci, jadi body dikirim sebagai objek bebas.

type Method = "get" | "post" | "put" | "patch" | "delete";
type Access = "public" | "optional" | "user" | "mentor" | "admin";
// [metode, path (dengan prefiks /api, parameter pakai :nama), tag, akses, ringkasan]
type Row = [Method, string, string, Access, string];

const ROWS: Row[] = [
  // Kesehatan
  ["get", "/health", "Kesehatan", "public", "Cek apakah API berjalan"],

  // Autentikasi (src/routes/auth.ts)
  ["get", "/api/auth/google", "Autentikasi", "public", "Mulai login dengan Google"],
  ["get", "/api/auth/google/callback", "Autentikasi", "public", "Callback setelah login Google"],
  ["post", "/api/auth/logout", "Autentikasi", "user", "Keluar dari sesi"],

  // Google Calendar mentor (src/routes/calendar.ts)
  ["get", "/api/auth/google/calendar", "Google Calendar", "mentor", "Mulai menghubungkan Google Calendar"],
  ["get", "/api/auth/google/calendar/callback", "Google Calendar", "mentor", "Callback setelah menghubungkan Google Calendar"],
  ["get", "/api/mentors/me/calendar", "Google Calendar", "mentor", "Status koneksi Google Calendar"],
  ["delete", "/api/mentors/me/calendar", "Google Calendar", "mentor", "Putuskan Google Calendar"],

  // Akun saya (src/routes/me.ts)
  ["get", "/api/me", "Akun saya", "user", "Data akun yang sedang login"],
  ["delete", "/api/me", "Akun saya", "user", "Hapus akun"],
  ["patch", "/api/me/profile", "Akun saya", "user", "Ubah profil"],
  ["get", "/api/me/bookmarks", "Akun saya", "user", "Daftar kegiatan yang di-bookmark"],
  ["get", "/api/me/lobbies", "Akun saya", "user", "Daftar lobi milik saya"],
  ["get", "/api/me/competitions", "Akun saya", "user", "Daftar lomba yang diikuti"],
  ["get", "/api/me/sessions", "Akun saya", "user", "Daftar sesi mentoring saya"],
  ["get", "/api/me/notifications", "Akun saya", "user", "Daftar notifikasi"],
  ["post", "/api/me/notifications/read-all", "Akun saya", "user", "Tandai semua notifikasi sudah dibaca"],
  ["post", "/api/me/notifications/:id/read", "Akun saya", "user", "Tandai satu notifikasi sudah dibaca"],

  // Pengguna dan master data
  ["get", "/api/users", "Pengguna", "user", "Daftar pengguna"],
  ["get", "/api/users/:id", "Pengguna", "user", "Detail pengguna"],
  ["get", "/api/master/faculties", "Master data", "user", "Daftar fakultas"],
  ["get", "/api/categories", "Kategori", "public", "Daftar kategori lomba"],

  // Kegiatan (src/routes/kegiatan.ts)
  ["get", "/api/kegiatan", "Kegiatan", "public", "Daftar kegiatan (lomba dan seminar)"],
  ["get", "/api/kegiatan/:id", "Kegiatan", "public", "Detail kegiatan"],
  ["get", "/api/kegiatan/:id/poster", "Kegiatan", "public", "Poster kegiatan"],
  ["post", "/api/kegiatan/:id/bookmark", "Kegiatan", "user", "Bookmark kegiatan"],
  ["delete", "/api/kegiatan/:id/bookmark", "Kegiatan", "user", "Hapus bookmark kegiatan"],
  ["get", "/api/kegiatan/:id/participants", "Kegiatan", "user", "Daftar peserta kegiatan"],
  ["put", "/api/kegiatan/:id/participation", "Kegiatan", "user", "Ikut kegiatan"],
  ["delete", "/api/kegiatan/:id/participation", "Kegiatan", "user", "Batal ikut kegiatan"],

  // Admin kegiatan (src/routes/adminKegiatan.ts)
  ["get", "/api/admin/kegiatan", "Admin Kegiatan", "admin", "Daftar semua kegiatan"],
  ["post", "/api/admin/kegiatan", "Admin Kegiatan", "admin", "Buat kegiatan"],
  ["get", "/api/admin/kegiatan/:id", "Admin Kegiatan", "admin", "Detail kegiatan"],
  ["patch", "/api/admin/kegiatan/:id", "Admin Kegiatan", "admin", "Ubah kegiatan"],
  ["delete", "/api/admin/kegiatan/:id", "Admin Kegiatan", "admin", "Hapus kegiatan"],
  ["get", "/api/admin/kegiatan/:id/tracks", "Admin Kegiatan", "admin", "Daftar track kegiatan"],
  ["post", "/api/admin/kegiatan/:id/tracks", "Admin Kegiatan", "admin", "Tambah track kegiatan"],
  ["patch", "/api/admin/kegiatan/:id/tracks/:trackId", "Admin Kegiatan", "admin", "Ubah track kegiatan"],
  ["delete", "/api/admin/kegiatan/:id/tracks/:trackId", "Admin Kegiatan", "admin", "Hapus track kegiatan"],
  ["post", "/api/admin/kegiatan/:id/publish", "Admin Kegiatan", "admin", "Publikasikan kegiatan"],

  // Pengajuan lomba dari luar (src/routes/submission.ts)
  ["post", "/api/submissions", "Pengajuan lomba", "public", "Ajukan lomba (multipart, dengan poster)"],
  ["get", "/api/submissions/confirm/:token", "Pengajuan lomba", "public", "Konfirmasi pengajuan dari tautan email"],
  ["get", "/api/submissions/resubmit/:token", "Pengajuan lomba", "public", "Lihat pengajuan untuk diajukan ulang"],
  ["post", "/api/submissions/resubmit/:token", "Pengajuan lomba", "public", "Ajukan ulang pengajuan (multipart)"],

  // Admin pengajuan lomba (src/routes/adminSubmission.ts)
  ["get", "/api/admin/submissions", "Admin Pengajuan lomba", "admin", "Daftar pengajuan lomba"],
  ["get", "/api/admin/submissions/:id", "Admin Pengajuan lomba", "admin", "Detail pengajuan lomba"],
  ["post", "/api/admin/submissions/:id/approve", "Admin Pengajuan lomba", "admin", "Setujui pengajuan lomba"],
  ["post", "/api/admin/submissions/:id/reject", "Admin Pengajuan lomba", "admin", "Tolak pengajuan lomba"],

  // Pengajuan mentor (src/routes/mentor.ts)
  ["post", "/api/mentor-applications", "Pengajuan mentor", "optional", "Ajukan diri menjadi mentor (multipart)"],
  ["get", "/api/admin/mentor-applications", "Admin Mentor", "admin", "Daftar pengajuan mentor"],
  ["get", "/api/admin/mentor-applications/:id", "Admin Mentor", "admin", "Detail pengajuan mentor"],
  ["get", "/api/admin/mentor-applications/:id/files/:kind", "Admin Mentor", "admin", "Unduh berkas pengajuan mentor"],
  ["post", "/api/admin/mentor-applications/:id/approve", "Admin Mentor", "admin", "Setujui pengajuan mentor"],
  ["post", "/api/admin/mentor-applications/:id/reject", "Admin Mentor", "admin", "Tolak pengajuan mentor"],
  ["patch", "/api/admin/mentors/:id", "Admin Mentor", "admin", "Ubah data mentor"],

  // Direktori mentor (src/routes/mentoring.ts)
  ["get", "/api/mentors", "Mentor", "public", "Daftar mentor"],
  ["get", "/api/mentors/:id", "Mentor", "public", "Profil mentor"],
  ["get", "/api/mentors/:id/photo", "Mentor", "public", "Foto mentor"],

  // Mentor saya (src/routes/mentoring.ts, dan src/routes/mentorPortal.ts)
  ["get", "/api/mentors/me", "Mentor saya", "mentor", "Profil mentor saya"],
  ["put", "/api/mentors/me/availability", "Mentor saya", "mentor", "Atur ketersediaan"],
  ["put", "/api/mentors/me/topics", "Mentor saya", "mentor", "Atur topik keahlian"],
  ["put", "/api/mentors/me/competitions", "Mentor saya", "mentor", "Atur lomba yang dibimbing"],
  ["post", "/api/mentors/me/slots", "Mentor saya", "mentor", "Buka slot jadwal"],
  ["delete", "/api/mentors/me/slots/:id", "Mentor saya", "mentor", "Hapus slot jadwal"],
  ["get", "/api/mentors/me/requests", "Portal mentor", "mentor", "Permintaan mentoring masuk"],
  ["get", "/api/mentors/me/sessions", "Portal mentor", "mentor", "Sesi mentoring saya"],
  ["get", "/api/mentors/me/honor", "Portal mentor", "mentor", "Rekap honor"],
  ["get", "/api/mentors/me/competitions", "Portal mentor", "mentor", "Lomba yang dibimbing"],
  ["post", "/api/mentors/me/competitions/:kegiatanId", "Portal mentor", "mentor", "Ambil lomba untuk dibimbing"],
  ["delete", "/api/mentors/me/competitions/:kegiatanId", "Portal mentor", "mentor", "Lepas lomba bimbingan"],
  ["get", "/api/mentors/me/profile", "Portal mentor", "mentor", "Profil portal mentor"],
  ["patch", "/api/mentors/me/profile", "Portal mentor", "mentor", "Ubah profil mentor"],

  // Mentoring (src/routes/mentoring.ts)
  ["post", "/api/mentorings", "Mentoring", "user", "Buat permintaan mentoring"],
  ["get", "/api/mentorings", "Mentoring", "user", "Daftar mentoring saya"],
  ["get", "/api/mentorings/:id", "Mentoring", "user", "Detail mentoring"],
  ["put", "/api/mentorings/:id/note", "Mentoring", "user", "Ubah catatan mentoring"],
  ["post", "/api/mentorings/:id/sessions", "Mentoring", "user", "Ajukan sesi mentoring"],
  ["post", "/api/mentoring-sessions/:id/proposal", "Mentoring", "user", "Ajukan jadwal sesi"],
  ["post", "/api/mentoring-sessions/:id/withdraw", "Mentoring", "user", "Tarik pengajuan sesi"],
  ["post", "/api/mentoring-sessions/:id/review", "Mentoring", "user", "Beri ulasan sesi"],
  ["post", "/api/admin/mentorings/:id/activate", "Admin Mentoring", "admin", "Aktifkan paket mentoring"],

  // Sesi mentor (src/routes/mentoring.ts)
  ["post", "/api/mentor-sessions/:id/accept", "Sesi mentor", "mentor", "Terima sesi"],
  ["put", "/api/mentor-sessions/:id/meet-url", "Sesi mentor", "mentor", "Isi tautan Meet"],
  ["post", "/api/mentor-sessions/:id/generate-meet", "Sesi mentor", "mentor", "Buat tautan Google Meet otomatis"],
  ["post", "/api/mentor-sessions/:id/propose", "Sesi mentor", "mentor", "Usulkan jadwal sesi"],
  ["post", "/api/mentor-sessions/:id/cancel", "Sesi mentor", "mentor", "Batalkan sesi"],
  ["post", "/api/mentor-sessions/:id/complete", "Sesi mentor", "mentor", "Tandai sesi selesai"],

  // Honor mentor (src/routes/mentoring.ts)
  ["get", "/api/admin/mentor-payouts", "Admin Honor mentor", "admin", "Daftar honor mentor"],
  ["post", "/api/admin/mentor-payouts/:id/paid", "Admin Honor mentor", "admin", "Tandai honor sudah dibayar"],

  // Laporan tim (src/routes/reports.ts, dan lobi)
  ["get", "/api/reports/:id/file", "Laporan tim", "user", "Unduh berkas laporan tim"],
  ["post", "/api/lobbies/:id/reports", "Laporan tim", "user", "Unggah laporan tim (multipart)"],
  ["get", "/api/admin/team-reports", "Admin Laporan tim", "admin", "Daftar laporan tim"],
  ["post", "/api/admin/team-reports/:id/approve", "Admin Laporan tim", "admin", "Setujui laporan tim"],
  ["post", "/api/admin/team-reports/:id/reject", "Admin Laporan tim", "admin", "Tolak laporan tim"],

  // Membership dan pembayaran (src/routes/membership.ts)
  ["get", "/api/membership/plans", "Membership", "user", "Daftar paket membership"],
  ["get", "/api/membership/me", "Membership", "user", "Status membership saya"],
  ["post", "/api/membership/checkout", "Membership", "user", "Buat transaksi membership"],
  ["get", "/api/membership/transactions", "Membership", "user", "Riwayat transaksi"],
  ["get", "/api/membership/transactions/:orderId", "Membership", "user", "Detail transaksi"],
  ["post", "/api/payments/webhook", "Pembayaran", "public", "Webhook dari payment gateway"],
  ["post", "/api/payments/simulate/:orderId", "Pembayaran", "user", "Simulasi pembayaran (uji coba)"],

  // Admin umum (src/routes/admin.ts)
  ["get", "/api/admin/overview", "Admin", "admin", "Ringkasan dashboard admin"],
  ["get", "/api/admin/mentors", "Admin", "admin", "Daftar mentor untuk admin"],
  ["get", "/api/admin/users", "Admin", "admin", "Daftar pengguna untuk admin"],
  ["put", "/api/admin/users/:id/admin", "Admin", "admin", "Ubah status admin pengguna"],
  ["get", "/api/admin/transactions", "Admin", "admin", "Daftar transaksi"],
  ["get", "/api/admin/transactions/:orderId", "Admin", "admin", "Detail transaksi"],

  // Lobi (src/routes/lobbies.ts)
  ["get", "/api/lobbies/by-code/:code", "Lobi", "public", "Cari lobi dengan kode undangan"],
  ["post", "/api/lobbies/by-code/:code/join", "Lobi", "user", "Gabung lobi dengan kode"],
  ["get", "/api/lobbies", "Lobi", "user", "Daftar lobi"],
  ["post", "/api/lobbies", "Lobi", "user", "Buat lobi"],
  ["get", "/api/lobbies/:id", "Lobi", "user", "Detail lobi"],
  ["patch", "/api/lobbies/:id", "Lobi", "user", "Ubah lobi"],
  ["post", "/api/lobbies/:id/edit", "Lobi", "user", "Ubah lobi (alternatif PATCH)"],
  ["post", "/api/lobbies/:id/join-requests", "Lobi", "user", "Ajukan gabung lobi"],
  ["post", "/api/lobbies/:id/join-requests/:userId/accept", "Lobi", "user", "Terima permintaan gabung"],
  ["post", "/api/lobbies/:id/join-requests/:userId/reject", "Lobi", "user", "Tolak permintaan gabung"],
  ["post", "/api/lobbies/:id/invites", "Lobi", "user", "Undang anggota"],
  ["post", "/api/lobbies/:id/invites/accept", "Lobi", "user", "Terima undangan"],
  ["post", "/api/lobbies/:id/invites/reject", "Lobi", "user", "Tolak undangan"],
  ["post", "/api/lobbies/:id/invite-code/regenerate", "Lobi", "user", "Buat ulang kode undangan"],
  ["post", "/api/lobbies/:id/leave", "Lobi", "user", "Keluar dari lobi"],
  ["post", "/api/lobbies/:id/kick/:userId", "Lobi", "user", "Keluarkan anggota"],
  ["post", "/api/lobbies/:id/ready", "Lobi", "user", "Tandai siap"],
  ["post", "/api/lobbies/:id/lock", "Lobi", "user", "Kunci lobi"],
  ["post", "/api/lobbies/:id/decision", "Lobi", "user", "Keputusan lobi"],
  ["get", "/api/lobbies/:id/messages", "Lobi", "user", "Daftar pesan lobi"],
  ["post", "/api/lobbies/:id/messages", "Lobi", "user", "Kirim pesan lobi"],
  ["post", "/api/lobbies/:id/disband", "Lobi", "user", "Bubarkan lobi"],
];

// Endpoint yang menerima berkas, jadi body-nya multipart/form-data.
const MULTIPART = new Set([
  "POST /api/submissions",
  "POST /api/submissions/resubmit/:token",
  "POST /api/mentor-applications",
  "POST /api/lobbies/:id/reports",
]);

const ACCESS_NOTE: Record<Access, string> = {
  public: "Tanpa login.",
  optional: "Login opsional. Jika login, respons bisa berisi data tambahan.",
  user: "Perlu login (cookie `va_token`).",
  mentor: "Perlu login dengan peran MENTOR.",
  admin: "Perlu login dengan peran ADMIN.",
};

const paths: Record<string, Record<string, unknown>> = {};

for (const [method, path, tag, access, summary] of ROWS) {
  const openApiPath = path.replace(/:(\w+)/g, "{$1}");
  const parameters = [...path.matchAll(/:(\w+)/g)].map(([, name]) => ({
    name,
    in: "path",
    required: true,
    schema: { type: "string" },
  }));

  const responses: Record<string, { description: string }> = { "200": { description: "Berhasil" } };
  if (access !== "public" && access !== "optional") {
    responses["401"] = { description: "Belum login atau sesi tidak valid" };
  }
  if (access === "mentor" || access === "admin") {
    responses["403"] = { description: "Peran tidak sesuai" };
  }

  const operation: Record<string, unknown> = {
    tags: [tag],
    summary,
    description: ACCESS_NOTE[access],
    parameters,
    security: access === "public" ? [] : access === "optional" ? [{}, { cookieAuth: [] }] : [{ cookieAuth: [] }],
    responses,
  };

  if (method !== "get" && method !== "delete") {
    const mediaType = MULTIPART.has(`${method.toUpperCase()} ${path}`) ? "multipart/form-data" : "application/json";
    operation.requestBody = { content: { [mediaType]: { schema: { type: "object" } } } };
  }

  (paths[openApiPath] ??= {})[method] = operation;
}

const tags = [...new Set(ROWS.map((row) => row[2]))].map((name) => ({ name }));

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Veteran Achieve API",
    version: "0.1.0",
    description:
      "Daftar endpoint API Veteran Achieve. Login memakai cookie `va_token` yang dibuat saat login Google. " +
      "Skema body belum dirinci, jadi isi body diisi sesuai kode di src/routes.",
  },
  servers: [{ url: "/" }],
  tags,
  components: {
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "va_token" },
    },
  },
  paths,
};
