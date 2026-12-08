"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CircleAlert, SearchX } from "lucide-react";
import { StateCard } from "@/components/lomba/StateCard";
import { fieldClass } from "@/components/tim/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { createLobby, getTeamEvents, type TeamEvent } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

export function CreateLobbyForm() {
  const { state, retry } = useAsyncData(getTeamEvents);

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-5">
      <Link href="/cari-tim" className={cn(buttonVariants({ variant: "pill-outline" }), "px-6 font-semibold")}>
        Kembali ke daftar lobby
      </Link>
      <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Buat Lobby</h1>
      {state.status === "loading" && (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat daftar lomba…
        </p>
      )}
      {state.status === "error" && (
        <StateCard
          icon={CircleAlert}
          tone="error"
          title="Daftar lomba gagal dimuat"
          description="Periksa koneksimu, lalu coba lagi."
        >
          <Button variant="pill-outline" className="px-6" onClick={retry}>
            Coba lagi
          </Button>
        </StateCard>
      )}
      {state.status === "success" &&
        (state.data.length > 0 ? (
          <Form events={state.data} />
        ) : (
          <StateCard
            icon={SearchX}
            title="Belum ada lomba tim"
            description="Lobby hanya bisa dibuat untuk lomba tim yang masih buka."
          />
        ))}
    </div>
  );
}

function Form({ events }: { events: TeamEvent[] }) {
  const router = useRouter();
  const [eventId, setEventId] = useState(events[0].id);
  const [trackId, setTrackId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [slots, setSlots] = useState(2);
  const [roles, setRoles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const event = events.find((e) => e.id === eventId)!;
  const tracks = event.tracks ?? [];
  // Satu cabang dipakai otomatis; lebih dari satu wajib dipilih (FR-79).
  const track = tracks.length === 1 ? tracks[0] : tracks.find((t) => t.id === trackId);
  const min = track?.minMembers ?? 2;
  const max = track?.maxMembers ?? event.teamSizeMax;
  const size = Math.min(Math.max(slots, min), max);
  const rolesNeeded = Array.from({ length: size - 1 }, (_, i) => roles[i] ?? "");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const lobby = await createLobby({
        kegiatanId: eventId,
        trackId: track?.id,
        teamName,
        slots: size,
        rolesNeeded,
      });
      router.push(`/cari-tim/${lobby.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Lomba
        <select
          value={eventId}
          onChange={(e) => {
            setEventId(e.target.value);
            setTrackId("");
          }}
          className={fieldClass}
        >
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
      </label>
      {tracks.length > 1 && (
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Cabang
          <select
            required
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            className={fieldClass}
          >
            <option value="" disabled>
              Pilih cabang
            </option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.minMembers}–{t.maxMembers} anggota)
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Nama tim
        <input
          required
          minLength={3}
          maxLength={50}
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Jumlah anggota (termasuk kamu)
        <select value={size} onChange={(e) => setSlots(Number(e.target.value))} className={fieldClass}>
          {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      {rolesNeeded.map((role, index) => (
        <label key={index} className="flex flex-col gap-1 text-sm font-semibold">
          Role yang dicari {index + 1}
          <input
            required
            minLength={2}
            maxLength={50}
            value={role}
            onChange={(e) => {
              const next = [...rolesNeeded];
              next[index] = e.target.value;
              setRoles(next);
            }}
            placeholder="Contoh: Frontend"
            className={fieldClass}
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="pill" className="self-start px-6 font-semibold" disabled={busy}>
        Buat Lobby
      </Button>
    </form>
  );
}
