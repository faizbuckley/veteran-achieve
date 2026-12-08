import { Suspense } from "react";
import { ResubmitView } from "@/components/submit/ConfirmView";

export const metadata = { title: "Ajukan Ulang Lomba — Veteran Achieve" };

export default function ResubmitPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p role="status" className="text-base text-[#5c4b50]">Memuat…</p>}>
      {params.then(({ token }) => (
        <ResubmitView key={token} token={token} />
      ))}
    </Suspense>
  );
}
