import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isExternalMentorSession } from "@/lib/student-gate";

/** Penjaga server panel mahasiswa. Membaca cookie, jadi harus berada di dalam <Suspense>. */
export async function StudentOnly({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await isExternalMentorSession(token)) redirect("/mentor");
  return children;
}

/** Layout siap pakai untuk segmen yang belum punya layout sendiri. */
export function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <StudentOnly>{children}</StudentOnly>
    </Suspense>
  );
}
