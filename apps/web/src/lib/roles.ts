/**
 * Mentor eksternal: akun MENTOR yang bukan mahasiswa (tanpa PARTICIPANT) dan bukan admin.
 * Aturannya sama dengan `requireStudent` di API.
 */
export function isExternalMentor(user: { roles?: Array<{ role: string } | string> } | null | undefined) {
  const roles = user?.roles?.map((r) => (typeof r === "string" ? r : r.role)) ?? [];
  return roles.includes("MENTOR") && !roles.includes("PARTICIPANT") && !roles.includes("ADMIN");
}
