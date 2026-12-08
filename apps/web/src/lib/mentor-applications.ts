import { ApiError } from "@/lib/profile";

export type MentorApplicationCreated = { id: string; status: "PENDING" };

export async function submitMentorApplication(body: FormData) {
  const response = await fetch("/api/mentor-applications", {
    method: "POST",
    credentials: "include",
    cache: "no-store",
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
