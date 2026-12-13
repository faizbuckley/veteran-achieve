"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Bell, CircleAlert } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { isExternalMentor } from "@/lib/roles";
import { actionFor, getNotifications, markRead, type Notification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const pill = cn(buttonVariants({ variant: "pill-outline", size: "lg" }), "px-4.5 font-semibold");

export function NotificationList() {
  const loader = useCallback(() => getNotifications(1), []);
  const { state, retry } = useAsyncData(loader);
  const [more, setMore] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [read, setRead] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const externalMentor = isExternalMentor(useAuth().user);

  const first = state.status === "success" ? state.data : null;
  const items = [...new Map([...(first?.data ?? []), ...more].map((n) => [n.id, n])).values()];

  async function open(id: string) {
    try {
      await markRead(id);
      setRead((current) => new Set(current).add(id));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function loadMore() {
    setError(null);
    try {
      const next = await getNotifications(page + 1);
      setMore((current) => [...current, ...next.data]);
      setPage(page + 1);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Notifikasi</h1>
          <p className="text-base font-normal text-muted-foreground">
            {state.status === "loading"
              ? "Memuat notifikasi…"
              : "Lihat pembaruan tentang lobby, mentoring, dan paket akun."}
          </p>
        </header>

        {state.status === "loading" ? (
          <div role="status" className="flex w-full flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
            <h2 className="text-xl font-medium">Memuat</h2>
            <p className="text-sm text-muted-foreground">Mohon tunggu sebentar.</p>
            <div aria-hidden="true" className="animate-pulse space-y-3 motion-reduce:animate-none">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-4 w-1/2 rounded bg-muted" />
              <div className="h-4 w-1/4 rounded bg-muted" />
            </div>
          </div>
        ) : (
          <Link href="/customer-service" className={pill}>
            Laporan saya
          </Link>
        )}

        {state.status === "error" && (
          <StateCard
            icon={CircleAlert}
            tone="error"
            title="Notifikasi gagal dimuat"
            description="Coba lagi beberapa saat lagi."
          >
            <Button variant="pill-outline" className="px-6" onClick={retry}>
              Coba lagi
            </Button>
          </StateCard>
        )}

        {first && items.length === 0 && (
          <div className="w-full">
            <StateCard
              icon={Bell}
              title="Belum ada notifikasi"
              description="Pembaruan lobby, mentoring, dan paket akan muncul di sini."
            />
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {items.length > 0 && (
          <ul className="flex w-full flex-col gap-4 rounded-2xl border border-brand-100 p-6">
            {items.map((item, index) => {
              const unread = !item.readAt && !read.has(item.id);
              const action = actionFor(item.type, externalMentor);
              const featured = index === 0;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex gap-4",
                    featured
                      ? "flex-col items-start rounded-2xl border border-brand-100 bg-card p-4"
                      : "flex-col items-start sm:flex-row sm:items-center",
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h2 className={featured ? "text-xl font-medium" : "font-sans text-base font-semibold"}>
                      {item.title}
                    </h2>
                    <p className="text-sm font-normal text-muted-foreground">{item.body}</p>
                    {unread && <p className="text-sm font-semibold text-brand-700">Belum dibaca</p>}
                  </div>
                  {action ? (
                    <Link href={action.href} className={pill} onClick={() => unread && void open(item.id)}>
                      {action.label}
                    </Link>
                  ) : (
                    unread && (
                      <button type="button" className={pill} onClick={() => void open(item.id)}>
                        Tandai dibaca
                      </button>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {first && page < first.meta.totalPages && (
          <Button variant="pill-outline" className="self-center px-6 font-semibold" onClick={loadMore}>
            Muat lebih banyak
          </Button>
        )}
      </div>
    </div>
  );
}
