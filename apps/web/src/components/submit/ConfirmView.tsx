"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { OUTLINE_BUTTON } from "@/components/admin/parts";
import {
  confirmSubmission,
  getResubmitDraft,
  type ConfirmResult,
  type ResubmitDraft,
} from "@/lib/submissions";
import { SubmitForm } from "./SubmitForm";
import { fromResubmit } from "./draft";

type State<T> = { status: "loading" } | { status: "ok"; data: T } | { status: "error"; message: string };

/** Memuat sekali per token. `load` harus fungsi yang hanya bergantung pada token. */
function useLoad<T>(token: string, load: (token: string) => Promise<T>): State<T> {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    load(token).then(
      (data) => {
        if (!cancelled) setState({ status: "ok", data });
      },
      (err: unknown) => {
        if (!cancelled) setState({ status: "error", message: err instanceof Error ? err.message : "Gagal memuat data" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token, load]);
  return state;
}

/** Halaman tautan konfirmasi di email (FR-78). Konfirmasi dijalankan sekali saat halaman dibuka. */
export function ConfirmView({ token }: { token: string }) {
  const state = useLoad<ConfirmResult>(token, confirmSubmission);

  if (state.status === "loading") {
    return <p role="status" className="text-base text-[#5c4b50]">Mengonfirmasi email…</p>;
  }
  if (state.status === "error") {
    return <Notice title="Tautan tidak bisa dipakai" body={state.message} />;
  }

  switch (state.data.status) {
    case "MENUNGGU":
      return (
        <Notice
          title="Email terkonfirmasi"
          body="Pengajuanmu masuk antrean admin. Kami mengabari lewat email setelah admin meninjaunya."
        />
      );
    case "DISETUJUI":
      return <Notice title="Lomba sudah disetujui" body="Pengajuan ini sudah disetujui dan tayang di Beranda." />;
    case "DITOLAK":
      return (
        <Notice
          title="Pengajuan sudah ditinjau"
          body="Pengajuan ini ditolak admin. Cek email untuk alasan dan tautan ajukan ulang."
        />
      );
    default:
      return <Notice title="Cek email kamu" body="Pengajuan ini belum selesai dikonfirmasi." />;
  }
}

/** Halaman ajukan ulang dari tautan penolakan (FR-78). Data lama sudah terisi. */
export function ResubmitView({ token }: { token: string }) {
  const state = useLoad<ResubmitDraft>(token, getResubmitDraft);

  if (state.status === "loading") {
    return <p role="status" className="text-base text-[#5c4b50]">Memuat data pengajuan…</p>;
  }
  if (state.status === "error") {
    return <Notice title="Tautan tidak bisa dipakai" body={state.message} />;
  }
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[640px] text-base leading-6 text-[#5c4b50]">
        Data dari pengajuan sebelumnya sudah terisi. Perbaiki bagian yang ditolak admin, lalu kirim ulang. Pengajuan
        lama tetap tersimpan sebagai riwayat.
      </p>
      <SubmitForm
        key={token}
        initial={fromResubmit(state.data)}
        resubmitToken={token}
        hasPoster={state.data.hasPoster}
      />
    </div>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] bg-white p-6 md:p-8">
      <h2 className="font-display text-3xl leading-10 font-bold text-[#1c1316]">{title}</h2>
      <p className="text-base leading-6 text-[#5c4b50]">{body}</p>
      <Link href="/" className={cn(OUTLINE_BUTTON, "self-start")}>
        Kembali ke Beranda
      </Link>
    </section>
  );
}
