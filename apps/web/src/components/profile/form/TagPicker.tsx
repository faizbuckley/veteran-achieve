"use client";

import { useState, type KeyboardEvent } from "react";
import { Chip, CONTROL } from "@/components/profile/form/fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Batas panjang satu isian di schemas/profile.ts.
const TAG_MAX_LENGTH = 40;

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

interface TagPickerProps {
  /** Dipakai untuk label, mis. "keahlian". */
  noun: string;
  suggestions: readonly string[];
  selected: string[];
  max: number;
  onChange: (next: string[]) => void;
}

export function TagPicker({ noun, suggestions, selected, max, onChange }: TagPickerProps) {
  // Pilihan yang pernah muncul tetap ditampilkan walau batal dipilih.
  const [extra, setExtra] = useState<string[]>(selected);
  const [draft, setDraft] = useState<string | null>(null);

  const options = [...suggestions, ...extra, ...selected].filter(
    (option, i, all) => all.findIndex((other) => same(other, option)) === i,
  );
  const isSelected = (option: string) => selected.some((item) => same(item, option));
  const full = selected.length >= max;

  function toggle(option: string) {
    onChange(isSelected(option) ? selected.filter((item) => !same(item, option)) : [...selected, option]);
  }

  function add() {
    const value = draft?.trim();
    if (value) {
      const known = options.find((option) => same(option, value)) ?? value;
      if (!isSelected(known) && !full) {
        setExtra((list) => [...list, known]);
        onChange([...selected, known]);
      }
    }
    setDraft(null);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault(); // jangan ikut mengirim form profil
      add();
    }
    if (event.key === "Escape") {
      event.nativeEvent.stopPropagation(); // Escape di luar ini menutup sidebar
      setDraft(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={noun} className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option}
            selected={isSelected(option)}
            disabled={full && !isSelected(option)}
            onClick={() => toggle(option)}
          >
            {option}
          </Chip>
        ))}
        {draft === null && (
          <Chip disabled={full} onClick={() => setDraft("")}>
            + Tambah {noun}
          </Chip>
        )}
      </div>

      {draft !== null && (
        <div className="flex max-w-md items-center gap-2">
          <input
            autoFocus
            value={draft}
            maxLength={TAG_MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            aria-label={`Nama ${noun} baru`}
            placeholder={`Nama ${noun} baru`}
            className={cn(CONTROL, "h-10 text-sm")}
          />
          <Button type="button" variant="pill" size="lg" className="px-4 font-semibold" onClick={add}>
            Tambah
          </Button>
          <Button type="button" variant="ghost" size="lg" className="px-3" onClick={() => setDraft(null)}>
            Batal
          </Button>
        </div>
      )}

      {full && (
        <p className="text-xs font-normal text-muted-foreground">
          Sudah {selected.length} {noun}, maksimal {max}.
        </p>
      )}
    </div>
  );
}
