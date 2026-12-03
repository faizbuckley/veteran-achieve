"use client";

import { Mic } from "lucide-react";
import { Panel, TextLink } from "@/components/dashboard/Panel";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatShortDate } from "@/lib/competition-format";
import { getUpcomingSeminar } from "@/lib/seminars";

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export function SeminarPanel() {
  const { state } = useAsyncData(getUpcomingSeminar);
  const seminar = state.status === "success" ? state.data : null;

  return (
    <Panel title="Seminar mendatang">
      {seminar ? (
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-50">
            <Mic aria-hidden="true" className="size-5 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{seminar.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatShortDate(seminar.startsAt)} · {formatTime(seminar.startsAt)} WIB
            </p>
          </div>
        </div>
      ) : (
        <p className="text-sm font-normal text-muted-foreground">
          {state.status === "loading" ? "Memuat seminar…" : "Belum ada seminar terjadwal."}
        </p>
      )}
      <TextLink href="/seminar">Lihat seminar</TextLink>
    </Panel>
  );
}
