"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppLayout } from "@/layouts/AppLayout";
import { buttonVariants } from "@/components/ui/button";

// Status dibaca dari server, bukan dari parameter URL (PRD v0.11, FR-33).
interface Order {
  orderId: string;
  amount: number;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED";
  planName: string;
}

const MESSAGES: Record<Order["status"], { title: string; body: string }> = {
  PAID: {
    title: "Pembayaran berhasil",
    body: "Paket kamu sudah aktif. Kalau paket Champion, kupon mentoring sudah masuk ke akunmu.",
  },
  PENDING: {
    title: "Menunggu pembayaran",
    body: "Pembayaranmu belum tercatat. Halaman ini akan menampilkan status terbaru saat dibuka ulang.",
  },
  FAILED: {
    title: "Pembayaran gagal",
    body: "Pembayaran tidak berhasil. Kamu bisa mencoba membeli paket lagi.",
  },
  EXPIRED: {
    title: "Pembayaran kedaluwarsa",
    body: "Pesanan ini sudah kedaluwarsa. Silakan buat pesanan baru dari halaman paket.",
  },
};

function readOrderParam() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("order");
}

export default function StatusPembayaranPage() {
  const [orderId] = useState<string | null>(readOrderParam);
  const [order, setOrder] = useState<Order | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const error = orderId ? fetchError : "Nomor pesanan tidak ditemukan.";

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/membership/transactions/${encodeURIComponent(orderId)}`, { credentials: "include" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message ?? "Status tidak bisa dimuat");
        setOrder(json.data);
      })
      .catch((err: Error) => setFetchError(err.message));
  }, [orderId]);

  const message = order ? MESSAGES[order.status] : null;

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-xl px-5 py-8 md:px-8">
        <h1 className="text-2xl font-semibold">Status pembayaran</h1>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {!error && !order && <p className="mt-6 text-sm text-muted-foreground">Memuat status…</p>}

        {order && message && (
          <section aria-live="polite" className="mt-6 rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">{message.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{message.body}</p>
            <p className="mt-4 text-sm">
              Paket {order.planName} · {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(order.amount)}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/membership" className={buttonVariants({ variant: "outline" })}>
                Kembali ke paket
              </Link>
              <Link href="/beranda" className={buttonVariants()}>
                Ke beranda
              </Link>
            </div>
          </section>
        )}
      </main>
    </AppLayout>
  );
}
