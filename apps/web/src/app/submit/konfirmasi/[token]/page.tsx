import { Suspense } from "react";
import { ConfirmView } from "@/components/submit/ConfirmView";

export const metadata = { title: "Konfirmasi Email — Veteran Achieve" };

export default function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p role="status" className="text-base text-[#5c4b50]">Memuat…</p>}>
      {params.then(({ token }) => (
        <ConfirmView key={token} token={token} />
      ))}
    </Suspense>
  );
}
