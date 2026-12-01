// Menentukan tampilan kartu Login dari query URL.
// ?error=<kode> dikirim backend saat login gagal (docs/api.md).
// ?state=<nama> hanya untuk meninjau UI di browser.

export type Notice = {
  tone: "error" | "warning";
  message: string;
};

export const NOTICES = {
  domain_not_allowed: {
    tone: "error",
    message:
      "Gunakan email @mahasiswa.upnvj.ac.id. Email lain tidak bisa masuk.",
  },
  mentor_pending: {
    tone: "warning",
    message:
      "Pengajuan mentor kamu masih ditinjau admin. Kami kabari lewat email setelah disetujui.",
  },
  google_denied: {
    tone: "error",
    message: "Login dibatalkan. Tekan tombol Google untuk mencoba lagi.",
  },
  state_mismatch: {
    tone: "error",
    message: "Sesi login sudah kedaluwarsa. Coba masuk sekali lagi.",
  },
  google_failed: {
    tone: "error",
    message: "Gagal terhubung ke Google. Coba lagi sebentar lagi.",
  },
  email_unverified: {
    tone: "error",
    message:
      "Email Google kamu belum diverifikasi. Verifikasi dulu, lalu coba lagi.",
  },
  account_deleted: {
    tone: "error",
    message: "Akun ini sudah dihapus dan tidak bisa dipakai masuk.",
  },
} satisfies Record<string, Notice>;

export type NoticeCode = keyof typeof NOTICES;

export type LoginState = {
  loading: boolean;
  notice: NoticeCode | null;
};

export const DEFAULT_LOGIN_STATE: LoginState = { loading: false, notice: null };

const PREVIEW_STATES: Record<string, LoginState> = {
  loading: { loading: true, notice: null },
  "invalid-domain": { loading: false, notice: "domain_not_allowed" },
  "mentor-pending": { loading: false, notice: "mentor_pending" },
};

export function resolveLoginState({
  state,
  error,
}: {
  state?: string | string[];
  error?: string | string[];
}): LoginState {
  // Object.hasOwn: nilai seperti "constructor" tidak boleh lolos sebagai kunci.
  if (typeof state === "string" && Object.hasOwn(PREVIEW_STATES, state)) {
    return PREVIEW_STATES[state];
  }
  if (typeof error !== "string" || !error) return DEFAULT_LOGIN_STATE;

  return {
    loading: false,
    notice: Object.hasOwn(NOTICES, error)
      ? (error as NoticeCode)
      : "google_failed",
  };
}
