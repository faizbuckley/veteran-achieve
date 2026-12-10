"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MentorHeading, Badge, EmptyState } from "@/components/mentor-dashboard/parts";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import { STAGE_LABEL, type OwnMentor } from "@/lib/mentor-dashboard";
import { formatSlot } from "@/lib/mentors";
import { formatDue, getPortalRequests, type PortalRequest } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { AcceptDialog, ProposeDialog, RejectDialog } from "./RequestDialogs";
import {
  BUTTON,
  CELL,
  CELL_STRONG,
  DataTable,
  FilterChips,
  Hint,
  PortalPage,
  QueryBoundary,
  StickyNote,
  firstName,
} from "./parts";

type Filter = "MENUNGGU" | "USULAN" | "DITERIMA";

const FILTER_STATE: Record<Filter, PortalRequest["state"]> = {
  MENUNGGU: "MENUNGGU_MENTOR",
  USULAN: "USULAN_WAKTU",
  DITERIMA: "TERKONFIRMASI",
};

const EMPTY_COPY: Record<Filter, { title: string; body: string }> = {
  MENUNGGU: {
    title: "Belum ada permintaan baru",
    body: "Permintaan muncul di sini saat tim memilih slotmu. Buka lebih banyak slot agar mudah ditemukan.",
  },
  USULAN: {
    title: "Belum ada usulan waktu terkirim",
    body: "Usulan waktu lain yang kamu kirim ke tim tampil di sini sampai mereka menjawab.",
  },
  DITERIMA: {
    title: "Belum ada sesi yang diterima",
    body: "Sesi yang sudah kamu terima dan terkonfirmasi tampil di sini.",
  },
};

const SM = "inline-flex min-h-9 items-center justify-center rounded-full px-4 text-sm font-semibold outline-none transition duration-200 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";
const ROW_BUTTON = {
  primary: `${SM} bg-[#9b1b3d] text-white hover:bg-[#7a1530]`,
  secondary: `${SM} border-[1.5px] border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3]`,
  ghost: `${SM} text-[#9b1b3d] hover:bg-[#fdf0f3]`,
};

export function RequestsView() {
  return <PortalPage>{(mentor) => <Requests mentor={mentor} />}</PortalPage>;
}

type Action = { kind: "terima" | "usul" | "tolak"; item: PortalRequest } | null;

function Requests({ mentor }: { mentor: OwnMentor }) {
  const query = useMentorQuery(getPortalRequests);
  return (
    <>
      <MentorHeading
        title="Permintaan sesi"
        description="Tinjau topik dan catatan pembeli sebelum menanggapi permintaan sesi."
      />
      <QueryBoundary query={query}>
        {(items) => <RequestTable items={items} mentor={mentor} reload={query.reload} />}
      </QueryBoundary>
    </>
  );
}

function RequestTable({ items, mentor, reload }: { items: PortalRequest[]; mentor: OwnMentor; reload: () => void }) {
  const [filter, setFilter] = useState<Filter>("MENUNGGU");
  const [action, setAction] = useState<Action>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      MENUNGGU: items.filter((i) => i.state === "MENUNGGU_MENTOR").length,
      USULAN: items.filter((i) => i.state === "USULAN_WAKTU").length,
      DITERIMA: items.filter((i) => i.state === "TERKONFIRMASI").length,
    }),
    [items],
  );
  const rows = items.filter((i) => i.state === FILTER_STATE[filter]);
  const focused = rows.find((r) => r.id === focusId) ?? rows[0];
  const close = () => setAction(null);

  return (
    <>
      <FilterChips
        label="Filter permintaan"
        value={filter}
        onChange={setFilter}
        options={[
          { key: "MENUNGGU", label: `Menunggu (${counts.MENUNGGU})` },
          { key: "USULAN", label: `Usulan terkirim (${counts.USULAN})` },
          { key: "DITERIMA", label: `Diterima (${counts.DITERIMA})` },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState
          title={EMPTY_COPY[filter].title}
          body={EMPTY_COPY[filter].body}
          action={
            filter === "MENUNGGU" ? (
              <Link href="/mentor/ketersediaan" className={BUTTON.secondary}>
                Atur ketersediaan
              </Link>
            ) : undefined
          }
        />
      ) : (
        <DataTable
          caption="Daftar permintaan sesi"
          rows={rows}
          rowKey={(r) => r.id}
          rowClass={(r) => (r.id === focused?.id ? "bg-[#fdf0f3]/50" : undefined)}
          columns={[
            { label: "Tim", width: "w-[170px]" },
            { label: "Lomba" },
            { label: "Sesi", width: "w-[150px]" },
            { label: "Waktu diminta (WIB)", width: "w-[170px]" },
            { label: filter === "DITERIMA" ? "Status" : "Batas respons", width: "w-[130px]" },
            { label: "Aksi", width: "w-[250px]" },
          ]}
          cells={(r) => [
            <button
              key="tim"
              type="button"
              aria-pressed={r.id === focused?.id}
              title="Lihat catatan pembeli"
              onClick={() => setFocusId(r.id)}
              className={cn(CELL_STRONG, "min-w-0 rounded text-left outline-none focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40")}
            >
              {r.teamName}
            </button>,
            <p key="lomba" className={CELL}>
              {r.competitionTitle ?? "—"}
            </p>,
            <p key="sesi" className={CELL}>
              {STAGE_LABEL[r.stage]}
            </p>,
            <p key="waktu" className={CELL}>
              {formatSlot(r.slot.startsAt)}
            </p>,
            r.state === "TERKONFIRMASI" ? (
              <Badge key="status">Terkonfirmasi</Badge>
            ) : (
              <p key="batas" className={CELL}>
                {r.respondBy ? formatDue(r.respondBy) : "—"}
              </p>
            ),
            r.state === "MENUNGGU_MENTOR" ? (
              <div key="aksi" className="flex items-center gap-1.5">
                <button type="button" onClick={() => setAction({ kind: "terima", item: r })} className={ROW_BUTTON.primary}>
                  Terima
                </button>
                <button type="button" onClick={() => setAction({ kind: "usul", item: r })} className={ROW_BUTTON.secondary}>
                  Usulkan
                </button>
                <button type="button" onClick={() => setAction({ kind: "tolak", item: r })} className={ROW_BUTTON.ghost}>
                  Tolak
                </button>
              </div>
            ) : r.state === "USULAN_WAKTU" ? (
              <p key="aksi" className="text-sm leading-5 text-[#5c4b50]">
                Menunggu jawaban tim
                {r.proposedStartsAt && ` untuk ${formatSlot(r.proposedStartsAt)}`}
              </p>
            ) : r.meetUrl ? (
              <a
                key="aksi"
                href={r.meetUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm leading-5 font-semibold text-[#9b1b3d] underline underline-offset-2"
              >
                Buka link meeting
              </a>
            ) : (
              <p key="aksi" className="text-sm leading-5 text-[#5c4b50]">
                —
              </p>
            ),
          ]}
        />
      )}

      {focused && <StickyNote author={firstName(focused.buyerName)} note={focused.buyerNote} updatedAt={focused.buyerNoteUpdatedAt} />}

      <Hint>Satu slot hanya untuk satu pembeli. Jika kamu menerima, slot lain yang bertabrakan otomatis tertutup.</Hint>

      {action?.kind === "terima" && (
        <AcceptDialog item={action.item} hasDefaultLink={mentor.checklist.meetUrl} onClose={close} onDone={reload} />
      )}
      {action?.kind === "usul" && <ProposeDialog item={action.item} mentor={mentor} onClose={close} onDone={reload} />}
      {action?.kind === "tolak" && <RejectDialog item={action.item} onClose={close} onDone={reload} />}
    </>
  );
}
