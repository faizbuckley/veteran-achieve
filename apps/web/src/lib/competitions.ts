// Satu-satunya pintu data lomba untuk UI. Saat integrasi, ganti isi kedua fungsi
// dengan fetch ke API; signature-nya tetap:
//   getCompetitions()          -> GET /api/kegiatan?jenis=LOMBA&limit=50
//   getCompetitionBySlug(slug) -> GET /api/kegiatan/:id (404 = null)
import {
  buildDummyCompetitions,
  type Competition,
  type CompetitionDetail,
} from "@/data/competitions";

// Jeda buatan supaya skeleton loading terlihat selama masih memakai data dummy.
const FAKE_LATENCY_MS = 500;

async function loadDummy(): Promise<CompetitionDetail[]> {
  await new Promise((resolve) => setTimeout(resolve, FAKE_LATENCY_MS));
  return buildDummyCompetitions(new Date());
}

export async function getCompetitions(): Promise<Competition[]> {
  return loadDummy();
}

export async function getCompetitionBySlug(slug: string): Promise<CompetitionDetail | null> {
  const all = await loadDummy();
  return all.find((competition) => competition.slug === slug) ?? null;
}
