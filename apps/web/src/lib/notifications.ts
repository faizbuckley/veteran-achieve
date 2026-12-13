// Notifikasi dari GET /me/notifications.

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export async function getNotifications(page: number) {
  const response = await fetch(`/api/me/notifications?limit=20&page=${page}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Gagal memuat notifikasi (${response.status})`);
  const body: { data: Notification[]; meta: { totalPages: number; unread: number } } =
    await response.json();
  return body;
}

async function post(path: string) {
  const response = await fetch(`/api/me/notifications/${path}`, {
    method: "POST",
    credentials: "include",
    keepalive: true,
  });
  if (!response.ok) throw new Error(`Gagal menandai notifikasi (${response.status})`);
}

export const markRead = (id: string) => post(`${encodeURIComponent(id)}/read`);

const ACTIONS: Record<string, { label: string; href: string }> = {
  LOBBY_REQUEST: { label: "Tinjau permintaan", href: "/cari-tim" },
  LOBBY_ACCEPTED: { label: "Buka lobby", href: "/cari-tim" },
  LOBBY_INVITE: { label: "Lihat undangan", href: "/cari-tim" },
  LOBBY_REJECTED: { label: "Cari tim lain", href: "/cari-tim" },
  LOBBY_EXPIRED: { label: "Buka Cari Tim", href: "/cari-tim" },
  LOBBY_DEADLINE: { label: "Buka Cari Tim", href: "/cari-tim" },
  LOBBY_DECIDED: { label: "Buka Cari Tim", href: "/cari-tim" },
  DEADLINE_REMINDER: { label: "Lihat lomba", href: "/lomba" },
  REPORT_REVIEWED: { label: "Buka Lomba Saya", href: "/lomba-saya" },
};

export function actionFor(type: string, externalMentor = false) {
  // Mentor eksternal tidak punya panel mahasiswa; notifikasi sesi mengarah ke permintaan sesi.
  if (externalMentor) {
    return type.startsWith("SESSION_") ? { label: "Lihat permintaan sesi", href: "/mentor/permintaan" } : null;
  }
  if (ACTIONS[type]) return ACTIONS[type];
  if (type === "MENTORING_ACTIVE" || type.startsWith("SESSION_")) {
    return { label: "Lihat Jadwal Sesi", href: "/mentoring" };
  }
  return null;
}
