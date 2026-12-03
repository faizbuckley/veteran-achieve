import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { HEADER_CARD, PAGE_TITLE } from "@/components/profile/ProfileHeader";
import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";

export function ProfileShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h1 className={PAGE_TITLE}>{title}</h1>
          {description && <p className="text-sm font-normal text-muted-foreground">{description}</p>}
        </header>
        {children}
      </div>
    </div>
  );
}

const Bar = ({ className }: { className: string }) => (
  <div className={`h-3 rounded-full bg-brand-50 ${className}`} />
);

export function ProfileSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <div className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
        <div className={HEADER_CARD}>
          <div className="size-22 shrink-0 rounded-3xl bg-brand-50" />
          <div className="flex flex-1 flex-col gap-3">
            <Bar className="h-7 w-2/5" />
            <Bar className="w-3/5" />
            <Bar className="w-1/4" />
          </div>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
            <Bar className="h-5 w-1/4" />
            <Bar className="w-4/5" />
            <Bar className="w-2/3" />
            <Bar className="w-3/4" />
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
            <Bar className="h-5 w-1/2" />
            <Bar className="w-full" />
            <Bar className="w-5/6" />
          </div>
        </div>
      </div>
      <p className="text-sm font-normal text-muted-foreground">Memuat profil…</p>
    </div>
  );
}

export function ProfileLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <h2 className="text-2xl font-bold">Profil belum bisa dimuat</h2>
      <p className="text-sm font-normal text-muted-foreground">
        Periksa koneksi internetmu, lalu coba lagi.
      </p>
      <Button variant="pill" size="xl" className="mt-2 px-6 font-semibold" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}
