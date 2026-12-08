// Pengajuan Jadi Mentor (FR-23, FR-50). Kontrak: apps/api/src/routes/mentor.ts.
import { ApiError } from "@/lib/profile";

export type MentorApplicationCreated = { id: string; status: "PENDING" };

/**
 * POST /api/mentor-applications (multipart). Boleh tanpa login; kalau ada sesi,
 * pengajuan dihubungkan ke akun. Error 400 membawa `fields` dengan kunci = nama isian.
 */
export async function submitMentorApplication(body: FormData) {
  const response = await fetch("/api/mentor-applications", {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    // Content-Type multipart diisi browser beserta boundary-nya.
    body,
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      json?.error?.message ?? `Permintaan gagal (${response.status})`,
      json?.error?.fields,
    );
  }
  if (!json?.data) throw new ApiError(response.status, "Format respons tidak dikenal");
  return json.data as MentorApplicationCreated;
}
