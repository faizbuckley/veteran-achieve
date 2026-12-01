import { Suspense } from "react";
import type { Metadata } from "next";
import CompactFooter from "@/components/CompactFooter";
import { Navbar } from "@/components/ui/navbar";
import Background from "./Background";
import HeroBrand from "./HeroBrand";
import LoginPanel from "./LoginPanel";
import { DEFAULT_LOGIN_STATE, resolveLoginState } from "./state";

export const metadata: Metadata = {
  title: "Masuk — Veteran Achieve",
  description:
    "Masuk ke Veteran Achieve dengan akun Google kampus @mahasiswa.upnvj.ac.id.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-[linear-gradient(180deg,#ffffff_0%,#fef3f2_45%,#fce4e7_80%,#f9d4df_100%)] font-normal text-[#1c1316] selection:bg-[#f5b8c6]">
      <Background />
      <Navbar />

      {/* Navbar melayang (fixed), jadi main diberi jarak atas setinggi navbar + jeda. */}
      <main className="flex-1 px-5 pt-27 pb-12 lg:px-8 lg:pt-40 lg:pb-24">
        {/* Mobile: kartu dulu, baru pesan produk. Desktop: dua kolom. */}
        <div className="mx-auto flex w-full max-w-[464px] flex-col gap-6 lg:max-w-[1200px] lg:flex-row lg:items-center lg:gap-8 xl:gap-16">
          <div className="order-2 lg:order-1 lg:min-w-0 lg:flex-1">
            <HeroBrand />
          </div>
          <div className="order-1 lg:order-2 lg:w-[464px] lg:shrink-0">
            {/* Query URL baru ada saat request; sisanya tetap dirender statis. */}
            <Suspense fallback={<LoginPanel {...DEFAULT_LOGIN_STATE} />}>
              <LoginPanelFromQuery searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>

      <CompactFooter />
    </div>
  );
}

async function LoginPanelFromQuery({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const state = resolveLoginState(await searchParams);
  return <LoginPanel key={`${state.loading}-${state.notice}`} {...state} />;
}
