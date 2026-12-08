"use client";

import { cn } from "@/lib/utils";
import { GHOST_BUTTON } from "@/components/admin/parts";
import type { TrackDraft } from "./draft";
import { Field, SelectField, TextArea } from "./fields";

const MODE_OPTIONS: [string, string][] = [
  ["ONLINE", "Online"],
  ["OFFLINE", "Offline"],
  ["HYBRID", "Hybrid"],
];

const REGION_OPTIONS: [string, string][] = [
  ["JABODETABEK", "Jabodetabek"],
  ["JAWA", "Jawa"],
  ["LUAR_JAWA", "Luar Jawa"],
];

/** Satu cabang (FR-79). `errors` memakai kunci server, misalnya `tracks.0.name`. */
export function TrackFields({
  index,
  track,
  errors,
  onChange,
  onRemove,
}: {
  index: number;
  track: TrackDraft;
  errors: Record<string, string>;
  onChange: (patch: Partial<TrackDraft>) => void;
  onRemove?: () => void;
}) {
  const key = (name: string) => `tracks.${index}.${name}`;
  const err = (name: string) => errors[key(name)];
  const id = (name: string) => `track-${index}-${name}`;
  const offline = track.mode === "OFFLINE" || track.mode === "HYBRID";

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-[#eadfe2] bg-[#fdf9f9] p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-[#1c1316]">Cabang {index + 1}</h3>
        {onRemove && (
          <button type="button" onClick={onRemove} className={cn(GHOST_BUTTON, "px-3 text-sm text-[#b42318]")}>
            Hapus cabang
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field
          id={id("name")}
          label="Nama cabang"
          required
          maxLength={80}
          placeholder="Contoh: Penyisihan"
          value={track.name}
          error={err("name")}
          onChange={(name) => onChange({ name })}
        />
        <Field
          id={id("category")}
          label="Kategori cabang (opsional)"
          maxLength={60}
          value={track.category}
          error={err("category")}
          onChange={(category) => onChange({ category })}
        />
        <SelectField
          id={id("mode")}
          label="Format"
          required
          placeholder="Pilih format"
          options={MODE_OPTIONS}
          value={track.mode}
          error={err("mode")}
          onChange={(value) => onChange({ mode: value as TrackDraft["mode"] })}
        />
        {offline && (
          <SelectField
            id={id("region")}
            label="Wilayah"
            required
            placeholder="Pilih wilayah"
            options={REGION_OPTIONS}
            value={track.region}
            error={err("region")}
            onChange={(value) => onChange({ region: value as TrackDraft["region"] })}
          />
        )}
        <Field
          id={id("deadline")}
          label="Batas pendaftaran cabang"
          type="date"
          required
          value={track.deadline}
          error={err("deadline")}
          onChange={(deadline) => onChange({ deadline })}
        />
        <Field
          id={id("registerUrl")}
          label="Link pendaftaran"
          type="url"
          required
          placeholder="https://..."
          value={track.registerUrl}
          error={err("registerUrl")}
          onChange={(registerUrl) => onChange({ registerUrl })}
        />
        <Field
          id={id("minMembers")}
          label="Minimal anggota"
          required
          inputMode="numeric"
          placeholder="1 sampai 10"
          value={track.minMembers}
          error={err("minMembers")}
          onChange={(minMembers) => onChange({ minMembers })}
        />
        <Field
          id={id("maxMembers")}
          label="Maksimal anggota"
          required
          inputMode="numeric"
          placeholder="1 sampai 10"
          value={track.maxMembers}
          error={err("maxMembers")}
          onChange={(maxMembers) => onChange({ maxMembers })}
        />
        <Field
          id={id("fee")}
          label="Biaya pendaftaran"
          inputMode="numeric"
          placeholder="0 jika gratis"
          value={track.fee}
          error={err("fee")}
          onChange={(fee) => onChange({ fee })}
        />
        <Field
          id={id("prizePool")}
          label="Total hadiah (opsional)"
          inputMode="numeric"
          value={track.prizePool}
          error={err("prizePool")}
          onChange={(prizePool) => onChange({ prizePool })}
        />
        <Field
          id={id("guidebookUrl")}
          label="Link guidebook (opsional)"
          type="url"
          placeholder="https://..."
          value={track.guidebookUrl}
          error={err("guidebookUrl")}
          onChange={(guidebookUrl) => onChange({ guidebookUrl })}
        />
      </div>

      <TextArea
        id={id("requirements")}
        label="Syarat peserta"
        required
        rows={3}
        placeholder="Contoh: mahasiswa aktif S1 atau D3"
        value={track.requirements}
        error={err("requirements")}
        onChange={(requirements) => onChange({ requirements })}
      />
      <TextArea
        id={id("description")}
        label="Deskripsi cabang (opsional)"
        rows={3}
        value={track.description}
        error={err("description")}
        onChange={(description) => onChange({ description })}
      />
    </div>
  );
}
