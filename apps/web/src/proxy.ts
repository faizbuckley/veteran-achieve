// Next.js 16: "middleware.ts" sekarang bernama "proxy.ts".
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isExternalMentorSession } from "@/lib/student-gate";

/** Mentor eksternal yang membuka rute mahasiswa diarahkan ke dashboard mentor. */
export async function proxy(request: NextRequest) {
  // Matcher "/profil/:id" ikut menangkap Edit profil, yang dipakai semua akun.
  if (request.nextUrl.pathname === "/profil/edit") return NextResponse.next();
  if (await isExternalMentorSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/mentor", request.url));
  }
  return NextResponse.next();
}

// Daftar ini harus sejalan dengan layout yang memakai StudentOnly.
export const config = {
  matcher: [
    "/beranda/:path*",
    "/lomba/:path*",
    "/lomba-saya/:path*",
    "/cari-tim/:path*",
    "/cari-mentor/:path*",
    "/mentoring/:path*",
    "/bookmark/:path*",
    "/seminar/:path*",
    "/membership/:path*",
    "/pembayaran/:path*",
    "/profil/:id",
  ],
};
