// Satu-satunya pintu data lomba untuk UI, langsung dari API (docs/api.md, bagian Kegiatan).
// API hanya mengirim lomba yang sudah dipublikasikan dan belum lewat deadline.
import type { Competition, CompetitionBranch, CompetitionDetail, CompetitionMode, CompetitionRegion } from "@/data/competitions";

// API membatasi limit 50 per halaman.
const LIST_URL = "/api/kegiatan?jenis=LOMBA&limit=50";

/** Cabang seperti dikirim API (publicTrackSelect). */
interface ApiTrack {
  id: string;
  name: string;
  mode: CompetitionMode | null;
  region: CompetitionRegion | null;
  deadline: string | null;
  minMembers: number;
  maxMembers: number;
  fee: number;
  prizePool: number | null;
}

type ApiCompetition = {
  tracks?: ApiTrack[];
  mode: CompetitionMode;
  tipePeserta: "INDIVIDU" | "TIM";
  deadline: string;
  fee: number;
  prizePool: number | null;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
};

type ListItem = Omit<Competition, "slug" | "branches"> & ApiCompetition;
type DetailItem = Omit<CompetitionDetail, "slug" | "requirements" | "branches"> &
  ApiCompetition & {
    jenis: "LOMBA" | "SEMINAR";
    requirements: string | null;
  };

// Cabang kosong mewarisi format, tanggal, dan biaya dari lomba induk.
function toBranches(item: ApiCompetition): CompetitionBranch[] | undefined {
  if (!item.tracks || item.tracks.length === 0) return undefined;
  return item.tracks.map((track) => ({
    id: track.id,
    name: track.name,
    mode: track.mode ?? item.mode,
    tipePeserta: item.tipePeserta,
    teamSizeMin: track.minMembers,
    teamSizeMax: track.maxMembers,
    deadline: track.deadline ?? item.deadline,
    fee: track.fee,
    prizePool: track.prizePool,
  }));
}

function withBranches<T extends ApiCompetition>(item: T): Omit<T, "tracks"> & { branches?: CompetitionBranch[] } {
  const rest: Partial<T> = { ...item };
  delete rest.tracks;
  return { ...(rest as Omit<T, "tracks">), branches: toBranches(item) };
}

async function request(url: string): Promise<Response> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Gagal memuat lomba (${response.status})`);
  }
  return response;
}

async function getPage(page: number): Promise<{ data: ListItem[]; totalPages: number }> {
  const response = await request(`${LIST_URL}&page=${page}`);
  const body: { data?: ListItem[]; meta?: { totalPages: number } } | null = await response
    .json()
    .catch(() => null);
  if (!response.ok || !Array.isArray(body?.data) || !body.meta) {
    throw new Error("Format respons lomba tidak dikenal");
  }
  return { data: body.data, totalPages: body.meta.totalPages };
}

/** Semua halaman diambil karena pencarian dan filter dikerjakan di browser. */
export async function getCompetitions(): Promise<Competition[]> {
  const first = await getPage(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) => getPage(i + 2)),
  );
  return [first, ...rest]
    .flatMap((page) => page.data)
    .map((item) => ({ ...withBranches(item), slug: item.id }) as Competition);
}

/** Slug di URL adalah id lomba. `null` bila tidak ada. */
export async function getCompetitionBySlug(slug: string): Promise<CompetitionDetail | null> {
  const response = await request(`/api/kegiatan/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  const body: { data?: DetailItem } = await response.json();
  if (!body.data) throw new Error("Format respons lomba tidak dikenal");
  // Endpoint yang sama melayani seminar; id seminar bukan lomba.
  if (body.data.jenis !== "LOMBA") return null;
  return {
    ...withBranches(body.data),
    slug: body.data.id,
    requirements: body.data.requirements ?? "",
  } as CompetitionDetail;
}
