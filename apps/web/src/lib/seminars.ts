// Saat integrasi: GET /api/kegiatan?jenis=SEMINAR&limit=1
import { buildDummySeminars, type Seminar } from "@/data/seminars";

export async function getUpcomingSeminar(): Promise<Seminar | null> {
  return buildDummySeminars(new Date())[0] ?? null;
}
