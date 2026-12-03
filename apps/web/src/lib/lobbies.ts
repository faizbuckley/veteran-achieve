// Lobby milik pengguna, langsung dari API (docs/api.md, GET /me/lobbies).

export interface MyLobby {
  id: string;
  teamName: string;
  status: "OPEN" | "READY" | "FULL" | "LOCKED" | "DISBANDED";
  slots: number;
  filledSlots: number;
  openRoles: string[];
  kegiatan: { id: string; title: string };
  me: { status: string; origin: string };
}

/** Lobby aktif pertama; yang sudah diterima didahulukan dari yang masih menunggu. */
export async function getMyLobby(): Promise<MyLobby | null> {
  const response = await fetch("/api/me/lobbies?limit=20", {
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Gagal memuat lobby (${response.status})`);

  const body: { data?: MyLobby[] } = await response.json();
  if (!Array.isArray(body.data)) throw new Error("Format respons lobby tidak dikenal");

  const active = body.data.filter((lobby) => lobby.status !== "DISBANDED");
  return active.find((lobby) => lobby.me.status === "ACCEPTED") ?? active[0] ?? null;
}
