// Satu-satunya pintu data seminar untuk UI, langsung dari API (docs/api.md, bagian Kegiatan).
// API hanya mengirim seminar yang sudah tayang dan belum dimulai, terurut dari yang terdekat.
import type { CompetitionMode } from "@/data/competitions";

export type SeminarMode = CompetitionMode;

/** Item GET /kegiatan?jenis=SEMINAR. */
export interface Seminar {
  id: string;
  title: string;
  organizer: string;
  mode: SeminarMode;
  fee: number;
  posterUrl: string | null;
  startsAt: string;
  location: string | null;
}

/** GET /kegiatan/:id. */
export interface SeminarDetail extends Seminar {
  jenis: "LOMBA" | "SEMINAR";
  description: string;
  registerUrl: string;
  speaker: string | null;
}

// API membatasi limit 50 per halaman.
const LIST_URL = "/api/kegiatan?jenis=SEMINAR&limit=50";

async function request(url: string): Promise<Response> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Gagal memuat seminar (${response.status})`);
  }
  return response;
}

export async function getSeminars(): Promise<Seminar[]> {
  const response = await request(LIST_URL);
  const body: { data?: Seminar[] } | null = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body?.data)) throw new Error("Format respons seminar tidak dikenal");
  return body.data;
}

/** API belum punya slug, jadi detail diambil lewat id. `null` bila tidak ada. */
export async function getSeminarById(id: string): Promise<SeminarDetail | null> {
  const response = await request(`/api/kegiatan/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  const body: { data?: SeminarDetail } = await response.json();
  if (!body.data) throw new Error("Format respons seminar tidak dikenal");
  // Endpoint yang sama melayani lomba; id lomba bukan seminar.
  return body.data.jenis === "SEMINAR" ? body.data : null;
}

export async function getUpcomingSeminar(): Promise<Seminar | null> {
  return (await getSeminars())[0] ?? null;
}
