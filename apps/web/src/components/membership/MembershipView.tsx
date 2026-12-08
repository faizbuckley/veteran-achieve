"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { PlanCard } from "@/components/membership/PlanCard";
import { BUTTON, CARD, FooterArt, PageHeading } from "@/components/membership/parts";
import { Dialog } from "@/components/tim/parts";
import {
  bookmarkText,
  CHAMPION_COUPON,
  formatRupiah,
  lobbyText,
  MENTOR_PRICES,
  PLAN_COPY,
  planByCode,
} from "@/data/membership";
import {
  formatDate,
  getActiveLobbyCount,
  getBookmarkUsage,
  getMyMembership,
  getPlans,
  getTransactions,
  type MembershipTransaction,
  type MyMembership,
  type ServerPlan,
  type TransactionStatus,
} from "@/lib/membership";

interface Loaded {
  plans: ServerPlan[];
  membership: MyMembership;
  bookmarks: number;
  lobbies: number;
}

type State = { status: "loading" } | { status: "error"; message: string } | ({ status: "ready" } & Loaded);

async function loadAll(): Promise<Loaded> {
  const [plans, membership, bookmarks, lobbies] = await Promise.all([
    getPlans(),
    getMyMembership(),
    getBookmarkUsage(),
    getActiveLobbyCount(),
  ]);
  return { plans, membership, bookmarks, lobbies };
}

export function MembershipView() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [history, setHistory] = useState(false);

  const load = useCallback(() => {
    loadAll()
      .then((data) => setState({ status: "ready", ...data }))
      .catch((error: Error) => setState({ status: "error", message: error.message }));
  }, []);

  useEffect(load, [load]);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <PageHeading
          title="Paket & Membership"
          description="Pilih paket sesuai kebutuhanmu. Sesi Mentoring dibayar terpisah dan tetap opsional."
          action={
            <button
              type="button"
              onClick={() => setHistory(true)}
              className={`${BUTTON.ghost} shrink-0 max-sm:-ml-6`}
            >
              Riwayat transaksi
            </button>
          }
        />

        {state.status === "loading" && <LoadingBlocks />}

        {state.status === "error" && (
          <StateCard icon={CircleAlert} title="Paket belum bisa dimuat" description={state.message}>
            <button
              type="button"
              className={BUTTON.primary}
              onClick={() => {
                setState({ status: "loading" });
                load();
              }}
            >
              Coba lagi
            </button>
          </StateCard>
        )}

        {state.status === "ready" && <Content {...state} />}

        <FooterArt />
      </div>

      {history && <HistoryDialog onClose={() => setHistory(false)} />}
    </div>
  );
}

function Content({ plans, membership, bookmarks, lobbies }: Loaded) {
  const current = planByCode(membership.plan.code);
  const currentName = current?.name ?? membership.plan.name;
  const contender = plans.find((p) => p.code === "PRO");
  const isChampion = membership.plan.code === "CHAMPION";
  const usage = [
    { label: "Bookmark lomba", used: bookmarks, limit: membership.plan.maxBookmarks },
    { label: "Lobby aktif", used: lobbies, limit: membership.plan.maxActiveLobbies },
  ];
  const cards = PLAN_COPY.flatMap((copy) => {
    const server = plans.find((p) => p.code === copy.code);
    return server ? [{ copy, server }] : [];
  });

  return (
    <>
      <section className="relative overflow-hidden rounded-xl border border-[#eadfe2] bg-white px-5 py-4 text-sm leading-5 text-[#1c1316]">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#ebc55c]" />
        {membership.endsAt ? (
          <>
            <p className="font-semibold">
              Paket kamu: {currentName} · aktif sampai {formatDate(membership.endsAt)}
            </p>
            <p className="mt-0.5 font-normal">
              Paket tidak diperpanjang otomatis. Setelah masa aktif habis, akunmu kembali ke Rookie.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">Paket kamu: {currentName} (gratis)</p>
            {contender && (
              <p className="mt-0.5 font-normal">
                Naik ke Contender untuk {bookmarkText(contender.maxBookmarks).toLowerCase()} dan{" "}
                {lobbyText(contender.maxActiveLobbies).toLowerCase()}.
              </p>
            )}
          </>
        )}
      </section>

      <ul aria-label="Pemakaian paket" className="grid gap-4 sm:grid-cols-2">
        {usage.map(({ label, used, limit }) => (
          <li key={label} className={`${CARD} flex flex-col gap-2 p-5`}>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">{label}</p>
            <p className="font-display text-2xl leading-8 font-bold text-[#1c1316]">
              {used} / {limit ?? "Tanpa batas"}
            </p>
            {limit !== null && (
              <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={Math.min(used, limit)}
                className="h-2 overflow-hidden rounded-full bg-[#fbf7f7]"
              >
                <div
                  className="h-2 rounded-full bg-[#9b1b3d]"
                  style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>

      {membership.coupons.length > 0 && (
        <section aria-labelledby="kupon-mentoring" className={`${CARD} flex flex-col gap-3 p-5`}>
          <h2 id="kupon-mentoring" className="text-xl leading-7 font-medium text-[#1c1316]">
            Kupon Sesi Mentoring
          </h2>
          <ul className="flex flex-col gap-2 text-sm leading-5">
            {membership.coupons.map((coupon) => (
              <li
                key={coupon.id}
                className="flex flex-wrap justify-between gap-2 rounded-xl border border-[#eadfe2] px-4 py-3"
              >
                <span className="font-semibold text-[#1c1316]">{formatRupiah(coupon.amount)}</span>
                <span className="text-[#5c4b50]">
                  Berlaku sampai {formatDate(coupon.expiresAt, "medium")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Kolom mengikuti lebar konten (bukan layar) karena sidebar bisa dibuka. Di bawah
          ~330px per kartu, maskot menimpa harga. */}
      <div className="@container">
        <div className="grid gap-5 @min-[700px]:grid-cols-2 @min-[1040px]:grid-cols-3">
          {cards.map(({ copy, server }) => (
            <PlanCard
              key={copy.id}
              copy={copy}
              server={server}
              current={copy.code === membership.plan.code}
              blocked={isChampion && copy.code === "PRO" ? "Sudah termasuk di Champion" : undefined}
            />
          ))}
        </div>
      </div>

      <p className="text-xs leading-4 text-[#7d6a70]">
        Status paket hanya berubah setelah server menerima konfirmasi pembayaran dari payment
        gateway.
      </p>

      <section
        aria-labelledby="bandingkan-paket"
        className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] p-4 sm:p-6"
      >
        <h2 id="bandingkan-paket" className="text-2xl leading-8 font-bold text-[#1c1316]">
          Bandingkan paket
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] table-fixed text-left">
            <thead>
              <tr className="bg-[#fdf0f3] text-base leading-6">
                <th scope="col" className="rounded-l-lg py-2 pr-2 font-semibold text-[#1c1316]">
                  Manfaat
                </th>
                {cards.map(({ copy }) => (
                  <th
                    key={copy.id}
                    scope="col"
                    className="py-2 pr-2 font-semibold text-[#5c4b50] last:rounded-r-lg"
                  >
                    {copy.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm leading-5">
              {comparisonRows(cards.map((c) => c.server)).map(([benefit, ...values]) => (
                <tr key={benefit}>
                  <th scope="row" className="py-2 pr-2 font-normal text-[#1c1316]">
                    {benefit}
                  </th>
                  {values.map((value, index) => (
                    <td key={cards[index].copy.id} className="py-2 pr-2 font-normal text-[#5c4b50]">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="text-xl leading-7 font-medium text-[#1c1316]">
          Harga Sesi Mentoring per pembeli
        </h3>
        <ul className="grid gap-2 text-sm leading-5 font-normal text-[#5c4b50] sm:grid-cols-3">
          {MENTOR_PRICES.map((mentor) => (
            <li key={mentor.name}>
              {mentor.name} · {formatRupiah(mentor.price)}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function comparisonRows(plans: ServerPlan[]): string[][] {
  return [
    [
      "Harga",
      ...plans.map((p) => (p.price === 0 ? "Gratis" : `${formatRupiah(p.price)} / ${p.durationDays} hari`)),
    ],
    ["Bookmark", ...plans.map((p) => (p.maxBookmarks === null ? "Tanpa batas" : `${p.maxBookmarks} lomba`))],
    [
      "Lobby aktif",
      ...plans.map((p) => (p.maxActiveLobbies === null ? "Tanpa batas" : `${p.maxActiveLobbies} lobby`)),
    ],
    [
      "Kupon mentoring",
      ...plans.map((p) =>
        p.code === "CHAMPION"
          ? `1 × ${formatRupiah(CHAMPION_COUPON.amount)} · berlaku ${CHAMPION_COUPON.days} hari`
          : "—",
      ),
    ],
  ];
}

function LoadingBlocks() {
  return (
    <div aria-busy="true" aria-label="Memuat paket" className="flex flex-col gap-5">
      <div className="h-16 animate-pulse rounded-xl bg-white/70" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-28 animate-pulse rounded-2xl bg-white/70" />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[424px] animate-pulse rounded-3xl bg-white/70" />
        ))}
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<TransactionStatus, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Berhasil",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
};

function HistoryDialog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<MembershipTransaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTransactions()
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <Dialog title="Riwayat transaksi" onClose={onClose}>
      {error ? (
        <p role="alert" className="text-sm text-[#9b1b3d]">
          {error}
        </p>
      ) : !rows ? (
        <p className="text-sm text-[#5c4b50]">Memuat riwayat…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[#5c4b50]">Belum ada transaksi membership.</p>
      ) : (
        <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto text-sm leading-5">
          {rows.map((row) => (
            <li key={row.orderId}>
              <Link
                href={`/pembayaran/status?order=${encodeURIComponent(row.orderId)}`}
                className="flex flex-col gap-0.5 rounded-xl border border-[#eadfe2] px-4 py-3 outline-none hover:border-[#f5b8c6] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
              >
                <span className="flex justify-between gap-2 font-semibold text-[#1c1316]">
                  <span>{row.plan ? (planByCode(row.plan.code)?.name ?? row.plan.name) : "Sesi Mentoring"}</span>
                  <span>{formatRupiah(row.amount)}</span>
                </span>
                <span className="flex justify-between gap-2 text-xs text-[#5c4b50]">
                  <span>{formatDate(row.createdAt, "medium")}</span>
                  <span>{STATUS_LABEL[row.status]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
