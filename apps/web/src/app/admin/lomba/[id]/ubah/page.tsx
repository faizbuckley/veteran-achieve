import { Suspense } from "react";
import { KegiatanForm } from "@/components/admin/KegiatanForm";
import { LoadingState } from "@/components/admin/parts";

export default function AdminKegiatanEditPage({ params }: PageProps<"/admin/lomba/[id]/ubah">) {
  return (
    <Suspense fallback={<LoadingState />}>
      {params.then(({ id }) => (
        <KegiatanForm key={id} id={id} jenis="LOMBA" />
      ))}
    </Suspense>
  );
}
