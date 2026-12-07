"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { AppLayout } from "@/layouts/AppLayout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Paket membership (PRD v0.11, FR-29). Harga diambil dari server; teks fitur mengikuti PRD.
type PlanCode = "FREE" | "PRO" | "CHAMPION";

interface ServerPlan {
  code: PlanCode;
  price: number;
  durationDays: number;
  maxBookmarks: number | null;
  maxActiveLobbies: number | null;
}

interface Membership {
  plan: { code: PlanCode; name: string };
  endsAt: string | null;
  coupons: Array<{ id: string; amount: number; expiresAt: string }>;
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const CARDS = [
  {
    code: "FREE" as const,
    name: "Rookie",
    buy: null,
    features: ["Bookmark lomba maksimal 5", "1 lobby aktif sekaligus", "Gratis selamanya"],
  },
  {
    code: "PRO" as const,
    name: "Contender",
    buy: "CAPTAIN" as const,
    features: ["Bookmark lomba tanpa batas", "5 lobby aktif sekaligus", "Berlaku 30 hari per pembayaran"],
  },
  {
    code: "CHAMPION" as const,
    name: "Champion",
    buy: "CHAMPION" as const,
    features: [
      "Semua fitur Contender",
      "Kupon mentoring Rp50.000 setiap pembayaran",
      "Berlaku 30 hari per pembayaran",
    ],
  },
];

export default function MembershipPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<ServerPlan[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState<string | null>(null);

  // Loading awal sudah bernilai true; state diisi setelah fetch selesai.
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/membership/plans", { credentials: "include" }),
      fetch("/api/membership/me", { credentials: "include" }),
    ])
      .then(async ([planRes, meRes]) => {
        if (!planRes.ok || !meRes.ok) throw new Error("Gagal memuat paket");
        const planJson = await planRes.json();
        const meJson = await meRes.json();
        if (!active) return;
        setPlans(planJson.data);
        setMembership(meJson.data);
      })
      .catch(() => {
        if (active) setError("Paket belum bisa dimuat. Coba muat ulang halaman.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function buy(plan: "CAPTAIN" | "CHAMPION") {
    setBuying(plan);
    setError(null);
    try {
      const res = await fetch("/api/membership/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Checkout gagal");
        return;
      }
      router.push(json.data.paymentUrl);
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setBuying(null);
    }
  }

  const currentCode = membership?.plan.code;

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-5xl px-5 py-8 md:px-8">
        <h1 className="text-2xl font-semibold text-foreground">Paket &amp; Membership</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pilih paket yang sesuai. Paket aktif setelah pembayaran berhasil.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-sm text-muted-foreground">Memuat paket…</p>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {CARDS.map((card) => {
              const server = plans.find((p) => p.code === card.code);
              const isCurrent = currentCode === card.code;
              const alreadyChampion = currentCode === "CHAMPION" && card.buy === "CAPTAIN";
              const disabled = isCurrent || alreadyChampion || buying !== null || !card.buy || !server;
              return (
                <section
                  key={card.code}
                  aria-labelledby={`plan-${card.code}`}
                  className={cn(
                    "flex flex-col rounded-2xl border bg-card p-6",
                    isCurrent ? "border-primary ring-2 ring-primary/30" : "border-border",
                  )}
                >
                  <div className="flex items-baseline justify-between">
                    <h2 id={`plan-${card.code}`} className="text-lg font-semibold">
                      {card.name}
                    </h2>
                    {isCurrent && (
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        Paket kamu
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-3xl font-semibold">
                    {server ? (server.price === 0 ? "Gratis" : rupiah.format(server.price)) : "—"}
                    {server && server.price > 0 && (
                      <span className="ml-1 text-sm font-normal text-muted-foreground">/bulan</span>
                    )}
                  </p>
                  <ul className="mt-5 flex-1 space-y-2 text-sm">
                    {card.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  {card.buy && (
                    <Button
                      className="mt-6 w-full"
                      disabled={disabled}
                      onClick={() => card.buy && buy(card.buy)}
                    >
                      {buying === card.buy
                        ? "Memproses…"
                        : isCurrent
                          ? "Sedang aktif"
                          : alreadyChampion
                            ? "Sudah Champion"
                            : `Pilih ${card.name}`}
                    </Button>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {membership?.endsAt && (
          <p className="mt-6 text-sm text-muted-foreground">
            Paket aktif sampai{" "}
            {new Date(membership.endsAt).toLocaleDateString("id-ID", { dateStyle: "long" })}.
          </p>
        )}

        {membership && membership.coupons.length > 0 && (
          <section aria-labelledby="coupon-title" className="mt-8">
            <h2 id="coupon-title" className="text-base font-semibold">
              Kupon mentoring
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {membership.coupons.map((c) => (
                <li key={c.id} className="rounded-lg border border-border px-4 py-3">
                  {rupiah.format(c.amount)} · berlaku sampai{" "}
                  {new Date(c.expiresAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </AppLayout>
  );
}
