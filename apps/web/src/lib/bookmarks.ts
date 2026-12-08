import type { Competition } from "@/data/competitions";
import { ApiError } from "@/lib/lobbies";

export interface BookmarkItem extends Competition {
  bookmarkedAt: string;
  expired: boolean;
}

export interface BookmarkQuota {
  used: number;
  /** `null` berarti tanpa batas. */
  max: number | null;
}

export interface ActivePlan {
  code: string;
  name: string;
  maxBookmarks: number | null;
}

type ListItem = Omit<BookmarkItem, "slug">;

interface ListPage {
  data: ListItem[];
  meta: { totalPages: number; quota: BookmarkQuota };
}

async function request<T>(path: string, method: "GET" | "POST" | "DELETE" = "GET"): Promise<T | null> {
  const response = await fetch(`/api${path}`, { method, credentials: "include", cache: "no-store" });
  if (response.status === 204) return null;
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    throw new ApiError(
      json?.error?.message || `Gagal menghubungi server (${response.status})`,
      response.status,
      json?.error?.code,
    );
  }
  return json as T;
}

export async function getBookmarks(): Promise<{ items: BookmarkItem[]; quota: BookmarkQuota }> {
  const page = async (n: number) => (await request<ListPage>(`/me/bookmarks?limit=50&page=${n}`))!;
  const first = await page(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, i) => page(i + 2)),
  );
  const items = [first, ...rest].flatMap((p) => p.data).map((item) => ({ ...item, slug: item.id }));
  return { items, quota: first.meta.quota };
}

export async function getActivePlan(): Promise<ActivePlan | null> {
  const body = await request<{ data: { plan?: ActivePlan } }>("/me");
  return body?.data.plan ?? null;
}

export async function addBookmark(kegiatanId: string): Promise<BookmarkQuota> {
  const body = await request<{ data: { quota: BookmarkQuota } }>(
    `/kegiatan/${encodeURIComponent(kegiatanId)}/bookmark`,
    "POST",
  );
  return body!.data.quota;
}

export async function removeBookmark(kegiatanId: string): Promise<void> {
  await request(`/kegiatan/${encodeURIComponent(kegiatanId)}/bookmark`, "DELETE");
}

export const isQuotaExceeded = (error: unknown) =>
  error instanceof ApiError && error.code === "QUOTA_EXCEEDED";
