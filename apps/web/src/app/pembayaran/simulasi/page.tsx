"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/layouts/AppLayout";
import { Button } from "@/components/ui/button";

// Simulasi pembayaran internal untuk MVP (PRD v0.11, FR-30). Hasilnya tetap diproses server lewat jalur webhook.
interface Order {
  orderId: string;
  amount: number;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED";
  planName: string;
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function readOrderParam() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("order");
}

export default function SimulasiPembayaranPage() {
  const router = useRouter();
  const [orderId] = useState<string | null>(readOrderParam);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/membership/transactions/${encodeURIComponent(orderId)}`, { credentials: "include" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message ?? "Transaksi tidak ditemukan");
        setOrder(json.data);
      })
      .catch((err: Error) => setError(err.message));
  }, [orderId]);

  async function simulate(outcome: "success" | "failure") {
    if (!orderId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/payments/simulate/${encodeURIComponent(orderId)}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Simulasi gagal");
        return;
      }
      router.push(`/pembayaran/status?order=${encodeURIComponent(orderId)}`);
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  const isPending = order?.status === "PENDING";

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-xl px-5 py-8 md:px-8">
        <h1 className="text-2xl font-semibold">Simulasi pembayaran</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ini simulasi pembayaran internal untuk demo. Tidak ada uang yang benar-benar dipindahkan.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {!error && !order && <p className="mt-6 text-sm text-muted-foreground">Memuat transaksi…</p>}

        {order && (
          <section aria-labelledby="order-title" className="mt-6 rounded-2xl border border-border bg-card p-6">
            <h2 id="order-title" className="sr-only">
              Rincian pesanan
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Paket</dt>
                <dd className="font-medium">{order.planName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Total</dt>
                <dd className="font-medium">{rupiah.format(order.amount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Nomor pesanan</dt>
                <dd className="break-all font-mono text-xs">{order.orderId}</dd>
              </div>
            </dl>

            {isPending ? (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button className="flex-1" disabled={submitting} onClick={() => simulate("success")}>
                  Simulasikan pembayaran berhasil
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={submitting}
                  onClick={() => simulate("failure")}
                >
                  Simulasikan gagal
                </Button>
              </div>
            ) : (
              <div className="mt-6 text-sm">
                <p>Pesanan ini sudah tidak menunggu pembayaran.</p>
                <Link
                  href={`/pembayaran/status?order=${encodeURIComponent(order.orderId)}`}
                  className="mt-2 inline-block font-medium text-primary underline"
                >
                  Lihat status pembayaran
                </Link>
              </div>
            )}
          </section>
        )}
      </main>
    </AppLayout>
  );
}
