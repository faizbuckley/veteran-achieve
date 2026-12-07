import { Suspense } from "react";
import { KegiatanForm } from "@/components/admin/KegiatanForm";
import { LoadingState } from "@/components/admin/parts";

export default function AdminKegiatanNewPage({ searchParams }: PageProps<"/admin/lomba/baru">) {
  return (
    <Suspense fallback={<LoadingState />}>
      {searchParams.then(({ jenis }) => (
        <KegiatanForm key={String(jenis)} jenis={jenis === "SEMINAR" ? "SEMINAR" : "LOMBA"} />
      ))}
    </Suspense>
  );
}
