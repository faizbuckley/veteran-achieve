"use client";

import { Check, Circle, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCompetitions } from "@/lib/competitions";
import { showToast, Toaster } from "@/components/profile/Toast";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import {
  CHECKLIST_LABEL,
  DAY,
  HOUR,
  addSlot,
  formatHour,
  formatSlotRange,
  formatWeek,
  jakarta,
  removeSlot,
  setAvailability,
  setMentorCompetitions,
  setTopics,
  slotTime,
  weekStart,
  type MentorChecklist,
  type MentorSlot,
  type OwnMentor,
} from "@/lib/mentor-dashboard";
import { TOPIC_LABEL, formatSlot, type TopicKey } from "@/lib/mentors";
import { cn } from "@/lib/utils";
import {
  AcceptanceToggle,
  BUTTON,
  BUTTON_SM,
  CARD,
  H4,
  MentorDialog,
  MentorGate,
  MentorHeading,
} from "./parts";


const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
/** Jam baris grid: rentang waktu formulir mentor (pagi, siang, sore, malam) ditambah jam slot yang ada. */
const BASE_HOURS = [8, 9, 10, 13, 14, 15, 16, 17, 19, 20, 21];
const CAPACITY_CHOICES = [2, 4, 6];

export function MentorAvailabilityView() {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
      <Toaster />
      <MentorGate>{(data) => <Availability data={data} />}</MentorGate>
    </div>
  );
}

function Availability({ data }: { data: OwnMentor }) {
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const [copying, setCopying] = useState(false);
  const incomplete = Object.values(data.checklist).some((done) => !done);
  const [checklistOpen, setChecklistOpen] = useState(incomplete);
  const week = weekStart(now) + offset * 7 * DAY;

  /** Salin slot minggu sebelumnya ke minggu yang sedang dilihat (hanya jam yang masih akan datang). */
  async function copyPreviousWeek() {
    const from = week - 7 * DAY;
    const existing = new Set(data.slots.map((s) => new Date(s.startsAt).getTime()));
    const targets = data.slots
      .map((s) => new Date(s.startsAt).getTime())
      .filter((t) => t >= from && t < week)
      .map((t) => t + 7 * DAY)
      .filter((t) => t > Date.now() && !existing.has(t));
    if (targets.length === 0) {
      showToast("Tidak ada slot minggu lalu yang bisa disalin.");
      return;
    }
    setCopying(true);
    const results = await Promise.allSettled(targets.map((t) => addSlot(new Date(t))));
    await reloadMentor();
    setCopying(false);
    const ok = results.filter((r) => r.status === "fulfilled").length;
    showToast(ok === targets.length ? "Ketersediaan minggu ini tersimpan." : `${ok} dari ${targets.length} slot berhasil disalin.`);
  }

  return (
    <>
      <MentorHeading
        title="Ketersediaan"
        description="Buka slot 60 menit sesuai waktumu (WIB). Slot yang sudah diminta atau terisi tidak bisa dipakai tim lain."
        aside={
          <>
            <button type="button" disabled={copying} onClick={() => void copyPreviousWeek()} className={cn(BUTTON.secondary, "disabled:opacity-50")}>
              {copying ? "Menyalin…" : "Salin minggu lalu"}
            </button>
            <button type="button" onClick={() => setAdding(true)} className={BUTTON.primary}>
              Tambah slot
            </button>
          </>
        }
      />

      <div>
        <button
          type="button"
          aria-expanded={checklistOpen}
          aria-controls="checklist"
          onClick={() => setChecklistOpen((v) => !v)}
          className={BUTTON_SM.secondary}
        >
          {checklistOpen ? "Tutup checklist profil" : "Buka checklist profil"}
        </button>
      </div>
      {checklistOpen && <Checklist checklist={data.checklist} />}

      <AcceptanceToggle paused={data.paused} />
      <TopicsCard data={data} />
      <CompetitionsCard data={data} />
      <CapacityCard data={data} />

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={offset <= 0}
          onClick={() => setOffset((v) => v - 1)}
          className={cn(BUTTON.ghost, "px-3 disabled:pointer-events-none disabled:opacity-40")}
        >
          ‹ Minggu lalu
        </button>
        <p aria-live="polite" className="text-center text-sm leading-5 font-semibold text-[#1c1316]">
          {formatWeek(week)} · WIB
        </p>
        <button type="button" onClick={() => setOffset((v) => v + 1)} className={cn(BUTTON.ghost, "px-3")}>
          Minggu depan ›
        </button>
      </div>

      <SlotGrid data={data} week={week} now={now} />
      <Legend />
      <p className="text-xs leading-4 font-medium text-[#7d6a70]">
        Slot yang bertabrakan otomatis tidak bisa dibuka. Slot yang sudah diminta atau terisi tidak bisa dihapus; batalkan
        sesinya dari Dashboard agar tim diberi tahu.
      </p>

      {adding && <AddSlotDialog onClose={() => setAdding(false)} defaultWeek={week} />}
    </>
  );
}

/** Syarat agar mentor muncul di Cari Mentor. */
function Checklist({ checklist }: { checklist: MentorChecklist }) {
  const hint: Partial<Record<keyof MentorChecklist, string>> = {
    competitions: "Pilih di bagian Lomba yang kamu bimbing di bawah.",
    meetUrl: "Diambil dari formulir pendaftaran mentor.",
  };
  return (
    <section id="checklist" aria-label="Checklist profil mentor" className={cn(CARD, "flex scroll-mt-6 flex-col gap-2 p-4")}>
      <p className={H4}>Checklist profil</p>
      <p className="text-sm leading-5 text-[#5c4b50]">Profilmu tampil di Cari Mentor setelah semua item terpenuhi.</p>
      <ul className="flex flex-col gap-2">
        {(Object.keys(CHECKLIST_LABEL) as (keyof MentorChecklist)[]).map((key) => (
          <li key={key} className="flex items-start gap-2 text-sm leading-5">
            {checklist[key] ? (
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#9b1b3d]" />
            ) : (
              <Circle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#7d6a70]" />
            )}
            <span className={checklist[key] ? "text-[#1c1316]" : "text-[#5c4b50]"}>
              {CHECKLIST_LABEL[key]}
              <span className="sr-only">{checklist[key] ? " (sudah)" : " (belum)"}</span>
              {!checklist[key] && hint[key] && <span className="block text-xs text-[#7d6a70]">{hint[key]}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TOPIC_KEYS = Object.keys(TOPIC_LABEL) as TopicKey[];

/** Topik yang ditawarkan mentor. */
function TopicsCard({ data }: { data: OwnMentor }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(() =>
    data.topics.map((t) => ({ key: t.key ?? ("" as TopicKey | ""), note: t.note ?? "" })),
  );
  const ready = draft.every((t) => t.key);

  async function save() {
    if (!ready) return;
    setSaving(true);
    try {
      const [a, b] = draft.map((t) => ({ key: t.key as TopicKey, note: t.note.trim() || undefined }));
      await setTopics(a!, b!);
      await reloadMentor();
      showToast("Topik tersimpan. Berlaku untuk pembelian berikutnya.");
      setEditing(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Topik belum bisa disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="judul-topik" className={cn(CARD, "flex flex-col gap-2 p-4")}>
      <h2 id="judul-topik" className={H4}>
        Topik yang ditawarkan
      </h2>
      <p className="text-sm leading-5 text-[#5c4b50]">
        Tentukan topik dan penjelasan untuk kedua sesi. Perubahan berlaku untuk pembelian berikutnya.
      </p>
      {editing ? (
        <div className="flex flex-col gap-3">
          {draft.map((topic, i) => (
            <fieldset key={i} className="flex flex-col gap-2 rounded-xl border border-[#eadfe2] p-3">
              <legend className="px-1 text-sm font-semibold text-[#1c1316]">Sesi {i + 1}</legend>
              <select
                value={topic.key}
                aria-label={`Topik sesi ${i + 1}`}
                onChange={(e) => setDraft((d) => d.map((t, j) => (j === i ? { ...t, key: e.target.value as TopicKey } : t)))}
                className="min-h-11 rounded-xl border border-[#eadfe2] bg-white px-3 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
              >
                <option value="">Pilih topik</option>
                {TOPIC_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {TOPIC_LABEL[key]}
                  </option>
                ))}
              </select>
              <input
                value={topic.note}
                maxLength={300}
                aria-label={`Penjelasan sesi ${i + 1}`}
                placeholder="Penjelasan singkat, mis. Cari arah awal yang bisa diuji."
                onChange={(e) => setDraft((d) => d.map((t, j) => (j === i ? { ...t, note: e.target.value } : t)))}
                className="min-h-11 rounded-xl border border-[#eadfe2] bg-white px-3 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
              />
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(false)} className={BUTTON_SM.secondary}>
              Batal
            </button>
            <button type="button" disabled={!ready || saving} onClick={() => void save()} className={BUTTON_SM.primary}>
              {saving ? "Menyimpan…" : "Simpan topik"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {data.topics.map((topic, i) => (
            <div key={i} className="flex flex-col">
              <p className="text-base leading-6 font-semibold text-[#1c1316]">
                {topic.key ? TOPIC_LABEL[topic.key] : `Topik sesi ${i + 1} belum dipilih`}
              </p>
              <p className="text-sm leading-5 text-[#5c4b50]">{topic.note?.trim() || "Belum ada penjelasan."}</p>
            </div>
          ))}
          <div>
            <button type="button" onClick={() => setEditing(true)} className={BUTTON_SM.secondary}>
              Ubah topik
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Lomba yang dibimbing mentor. Tim hanya menemukan mentor lewat lomba ini. */
function CompetitionsCard({ data }: { data: OwnMentor }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<string[]>(() => data.competitions.map((c) => c.id));
  const [options, setOptions] = useState<{ id: string; title: string }[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!editing || options) return;
    getCompetitions()
      .then((list) => setOptions(list.map((c) => ({ id: c.id, title: c.title }))))
      .catch(() => setLoadError(true));
  }, [editing, options]);

  // Lomba yang sudah tertaut tetap muncul walau sudah tidak tayang, supaya bisa dilepas.
  const list = useMemo(() => {
    const merged = new Map((options ?? []).map((c) => [c.id, c]));
    for (const c of data.competitions) if (!merged.has(c.id)) merged.set(c.id, c);
    const q = query.trim().toLowerCase();
    return [...merged.values()].filter((c) => !q || c.title.toLowerCase().includes(q));
  }, [options, data.competitions, query]);

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 50 ? s : [...s, id]));
  }

  function startEdit() {
    setSelected(data.competitions.map((c) => c.id));
    setQuery("");
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    try {
      await setMentorCompetitions(selected);
      await reloadMentor();
      showToast(selected.length ? "Lomba yang kamu bimbing tersimpan." : "Semua lomba dilepas.");
      setEditing(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Daftar lomba belum bisa disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="judul-lomba-mentor" className={cn(CARD, "flex flex-col gap-2 p-4")}>
      <h2 id="judul-lomba-mentor" className={H4}>
        Lomba yang kamu bimbing
      </h2>
      <p className="text-sm leading-5 text-[#5c4b50]">
        Pilih minimal satu lomba. Profilmu muncul di Cari Mentor untuk tim yang ikut lomba tersebut.
      </p>

      {editing ? (
        <div className="flex flex-col gap-3">
          <label className="relative">
            <span className="sr-only">Cari lomba</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#7d6a70]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul lomba"
              className="min-h-11 w-full rounded-xl border border-[#eadfe2] bg-white pr-3 pl-9 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
            />
          </label>

          {loadError ? (
            <p className="text-sm text-[#b42318]">Daftar lomba gagal dimuat. Tutup lalu coba lagi.</p>
          ) : !options ? (
            <p className="text-sm text-[#5c4b50]">Memuat daftar lomba…</p>
          ) : list.length === 0 ? (
            <p className="text-sm text-[#5c4b50]">{query ? "Tidak ada lomba yang cocok." : "Belum ada lomba yang tayang."}</p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-xl border border-[#eadfe2] p-1">
              {list.map((c) => {
                const checked = selected.includes(c.id);
                return (
                  <li key={c.id}>
                    <label
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm leading-5 transition hover:bg-[#fdf0f3]",
                        checked && "bg-[#fdf0f3] font-semibold text-[#7a1530]",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(c.id)}
                        className="size-4 shrink-0 accent-[#9b1b3d]"
                      />
                      {c.title}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="text-xs leading-4 font-medium text-[#7d6a70]">{selected.length} lomba dipilih · maksimal 50</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(false)} className={BUTTON_SM.secondary}>
              Batal
            </button>
            <button type="button" disabled={saving} onClick={() => void save()} className={BUTTON_SM.primary}>
              {saving ? "Menyimpan…" : "Simpan lomba"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {data.competitions.length === 0 ? (
            <p className="text-base leading-6 font-semibold text-[#1c1316]">Belum ada lomba yang dipilih.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {data.competitions.map((c) => (
                <li key={c.id} className="rounded-full bg-[#fdf0f3] px-3 py-1 text-sm leading-5 font-semibold text-[#7a1530]">
                  {c.title}
                </li>
              ))}
            </ul>
          )}
          <div>
            <button type="button" onClick={startEdit} className={BUTTON_SM.secondary}>
              {data.competitions.length ? "Ubah lomba" : "Pilih lomba"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Batas jumlah sesi per minggu. */
function CapacityCard({ data }: { data: OwnMentor }) {
  const [saving, setSaving] = useState<number | null>(null);
  const { used, capacity } = data.cards.sessionsThisWeek;
  const choices = [...new Set([...CAPACITY_CHOICES, data.weeklyQuota])].filter((n) => n > 0).sort((a, b) => a - b);

  async function choose(value: number) {
    if (value === data.weeklyQuota) return;
    setSaving(value);
    try {
      await setAvailability({ weeklyQuota: value });
      await reloadMentor();
      showToast(`Kapasitas mingguan jadi ${value} sesi.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Kapasitas belum bisa disimpan.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <section aria-labelledby="judul-kapasitas" className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] bg-white/60 p-6">
      <h2 id="judul-kapasitas" className={H4}>
        Kapasitas sesi mingguan
      </h2>
      <p className="text-sm leading-5 text-[#5c4b50]">
        Kuota dihitung berdasarkan minggu jadwal sesi, Senin sampai Minggu.{" "}
        {used > 0 ? `Minggu ini ${used} sesi sudah terisi.` : "Minggu ini belum ada sesi terisi."}
      </p>
      <div role="radiogroup" aria-label="Kapasitas per minggu" className="flex flex-wrap gap-2">
        {choices.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === data.weeklyQuota}
            disabled={saving !== null}
            onClick={() => void choose(n)}
            className={n === data.weeklyQuota ? BUTTON_SM.primary : BUTTON_SM.secondary}
          >
            {saving === n ? "Menyimpan…" : `${n} sesi`}
          </button>
        ))}
      </div>
      <p className="text-base leading-6 font-semibold text-[#7a1530]">
        {capacity === 0 ? "Kapasitas 0: profilmu belum tampil di Cari Mentor" : `Sisa ${Math.max(0, capacity - used)} sesi minggu ini`}
      </p>
    </section>
  );
}

type CellState = "free" | "requested" | "proposed" | "booked" | "empty" | "past";

const CELL_STYLE: Record<CellState, string> = {
  free: "border-solid border-[#f5b8c6] bg-[#fdf0f3] text-[#7a1530] hover:bg-[#fbdde4]",
  requested: "border-solid border-[#ebc55c] bg-[#fff6db] text-[#6b4b00]",
  proposed: "border-dashed border-[#ebc55c] bg-[#fffbee] text-[#6b4b00]",
  booked: "border-solid border-[#9b1b3d] bg-[#9b1b3d] text-white",
  empty: "border-dashed border-[#eadfe2] bg-white text-[#7d6a70] hover:border-[#9b1b3d]/50 hover:text-[#9b1b3d]",
  past: "border-solid border-[#eadfe2] bg-[#fbf7f7] text-[#7d6a70]",
};

interface Cell {
  at: number;
  state: CellState;
  label: string;
  slot: MentorSlot | null;
}

/** Klik sel kosong untuk membuka slot, klik "Tersedia" untuk menutupnya. */
function SlotGrid({ data, week, now }: { data: OwnMentor; week: number; now: number }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [closing, setClosing] = useState<MentorSlot | null>(null);

  const inWeek = data.slots.filter((s) => {
    const t = new Date(s.startsAt).getTime();
    return t >= week && t < week + 7 * DAY;
  });
  const hours = [...new Set([...BASE_HOURS, ...inWeek.map((s) => jakarta(s.startsAt).hour)])].sort((a, b) => a - b);

  const byStart = new Map(inWeek.map((s) => [`${jakarta(s.startsAt).weekday}-${jakarta(s.startsAt).hour}`, s]));
  const requestBySlot = new Map(data.requests.map((r) => [r.slot.startsAt, r]));
  const proposedBySlot = new Map(data.requests.filter((r) => r.proposedSlotId).map((r) => [r.proposedSlotId!, r]));
  const scheduleBySlot = new Map(data.schedule.map((s) => [s.slot.startsAt, s]));

  function cell(weekday: number, hour: number): Cell {
    const at = slotTime(week, weekday, hour);
    const slot = byStart.get(`${weekday}-${hour}`) ?? null;
    const past = (slot ? new Date(slot.startsAt).getTime() : at) <= now;
    if (!slot) return { at, slot, state: past ? "past" : "empty", label: past ? "" : "+" };
    const time = jakarta(slot.startsAt).minute ? ` ${formatHour(slot.startsAt)}` : "";
    const request = requestBySlot.get(slot.startsAt);
    if (request && request.state === "MENUNGGU_MENTOR") return { at, slot, state: "requested", label: `Diminta · ${request.buyerName}${time}` };
    const schedule = scheduleBySlot.get(slot.startsAt);
    if (schedule) return { at, slot, state: "booked", label: `Terisi · ${schedule.buyerName}${time}` };
    if (slot.booked) return { at, slot, state: request ? "requested" : "booked", label: request ? `Diminta · ${request.buyerName}` : `Terisi${time}` };
    const proposed = proposedBySlot.get(slot.id);
    if (proposed) return { at, slot, state: "proposed", label: `Diusulkan · ${proposed.buyerName}${time}` };
    if (past) return { at, slot, state: "past", label: `Lewat${time}` };
    return { at, slot, state: "free", label: `Tersedia${time}` };
  }

  async function open(at: number) {
    setBusy(at);
    try {
      await addSlot(new Date(at));
      await reloadMentor();
      showToast(`Slot ${formatSlot(new Date(at).toISOString())} WIB dibuka.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Slot belum bisa dibuka.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={cn(CARD, "overflow-x-auto p-4")}>
      <table className="w-full min-w-[720px] border-separate border-spacing-2">
        <caption className="sr-only">Slot 60 menit minggu {formatWeek(week)}, waktu WIB</caption>
        <thead>
          <tr>
            <th scope="col" className="w-14">
              <span className="sr-only">Jam</span>
            </th>
            {DAYS.map((day, i) => (
              <th key={day} scope="col" className="text-center text-sm leading-5 font-semibold text-[#5c4b50]">
                {day} {jakarta(week + i * DAY).date}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map((hour) => (
            <tr key={hour}>
              <th scope="row" className="w-14 text-left text-sm leading-5 font-normal text-[#5c4b50]">
                {String(hour).padStart(2, "0")}.00
              </th>
              {DAYS.map((day, weekday) => {
                const c = cell(weekday, hour);
                const label = `${day} ${jakarta(c.at).date}, ${String(hour).padStart(2, "0")}.00`;
                const base = cn(
                  "flex h-12 w-full items-center justify-center rounded-lg border px-2 text-center text-xs leading-4 font-medium outline-none transition focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/30",
                  CELL_STYLE[c.state],
                );
                return (
                  <td key={day} className="p-0">
                    {c.state === "empty" ? (
                      <button type="button" disabled={busy !== null} aria-label={`Buka slot ${label}`} onClick={() => void open(c.at)} className={cn(base, "disabled:opacity-60")}>
                        {busy === c.at ? "…" : "+"}
                      </button>
                    ) : c.state === "free" ? (
                      <button type="button" aria-label={`Tutup slot ${label}`} onClick={() => setClosing(c.slot)} className={base}>
                        {c.label}
                      </button>
                    ) : (
                      <div className={base}>
                        <span className="line-clamp-2">{c.label}</span>
                        {!c.label && <span className="sr-only">Sudah lewat</span>}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {closing && <CloseSlotDialog slot={closing} onClose={() => setClosing(null)} />}
    </div>
  );
}

function CloseSlotDialog({ slot, onClose }: { slot: MentorSlot; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await removeSlot(slot.id);
      await reloadMentor();
      showToast("Slot ditutup.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Slot belum bisa ditutup.");
      setBusy(false);
    }
  }

  return (
    <MentorDialog
      title="Tutup slot ini?"
      description={`${formatSlotRange(slot)}. Tim tidak bisa lagi memilih waktu ini.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button type="button" disabled={busy} onClick={() => void confirm()} className={cn(BUTTON.primary, "disabled:opacity-50")}>
            {busy ? "Menutup…" : "Tutup slot"}
          </button>
        </>
      }
    >
      {error && (
        <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </MentorDialog>
  );
}

/** Tanggal (YYYY-MM-DD) WIB untuk input date. */
function isoDate(at: number) {
  const j = jakarta(at);
  return `${j.year}-${String(j.month + 1).padStart(2, "0")}-${String(j.date).padStart(2, "0")}`;
}

function AddSlotDialog({ onClose, defaultWeek }: { onClose: () => void; defaultWeek: number }) {
  const now = useNow();
  const today = isoDate(now);
  const initial = isoDate(Math.max(defaultWeek, now));
  const [date, setDate] = useState(initial);
  const [hour, setHour] = useState(19);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [y, m, d] = date.split("-").map(Number);
  const at = Date.UTC(y!, m! - 1, d!, hour) - 7 * HOUR;
  const future = at > now;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await addSlot(new Date(at));
      await reloadMentor();
      showToast(`Slot ${formatSlot(new Date(at).toISOString())} WIB dibuka.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Slot belum bisa dibuka.");
      setBusy(false);
    }
  }

  const field =
    "min-h-12 rounded-xl border border-[#eadfe2] bg-white px-3 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20";

  return (
    <MentorDialog
      title="Tambah slot"
      description="Slot selalu 60 menit, dalam waktu WIB."
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button type="button" disabled={busy || !date || !future} onClick={() => void save()} className={cn(BUTTON.primary, "disabled:opacity-50")}>
            {busy ? "Menyimpan…" : "Buka slot"}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Tanggal
          <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Jam mulai
          <select value={hour} onChange={(e) => setHour(Number(e.target.value))} className={field}>
            {Array.from({ length: 17 }, (_, i) => i + 6).map((h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, "0")}.00–{String(h + 1).padStart(2, "0")}.00
              </option>
            ))}
          </select>
        </label>
      </div>
      {!future && date && <p className="text-xs leading-4 text-[#b42318]">Pilih waktu yang belum lewat.</p>}
      {error && (
        <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </MentorDialog>
  );
}

function Legend() {
  const items: [CellState, string][] = [
    ["free", "Tersedia. Tim bisa meminta"],
    ["requested", "Diminta. Menunggu responsmu"],
    ["proposed", "Diusulkan. Menunggu jawaban tim"],
    ["booked", "Terisi. Sesi terkonfirmasi"],
    ["empty", "Kosong. Klik untuk membuka slot"],
  ];
  return (
    <ul aria-label="Keterangan warna slot" className="flex flex-wrap items-center gap-4">
      {items.map(([state, label]) => (
        <li key={state} className="flex items-center gap-1.5 text-xs leading-4 font-medium text-[#5c4b50]">
          <span aria-hidden="true" className={cn("size-3.5 rounded border", CELL_STYLE[state])} />
          {label}
        </li>
      ))}
    </ul>
  );
}
