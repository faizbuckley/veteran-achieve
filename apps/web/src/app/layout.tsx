import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "@fontsource-variable/plus-jakarta-sans";
import { AuthProvider } from "@/context/AuthContext";
import CustomCursor from "@/components/CustomCursor";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Veteran Achieve — Platform Lomba Mahasiswa UPNVJ",
  description:
    "Temukan lomba yang sesuai, bentuk tim yang saling melengkapi, dan dapat bimbingan mentor berpengalaman sampai siap berlomba.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${spaceGrotesk.variable} scroll-smooth`} suppressHydrationWarning>
      <body
        style={{ fontFamily: "'Plus Jakarta Sans Variable', sans-serif" }}
        className="bg-white text-[#1C1917] antialiased"
      >
        <AuthProvider>{children}</AuthProvider>
        <CustomCursor />
      </body>
    </html>
  );
}