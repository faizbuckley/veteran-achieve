"use client";

import { useState, type KeyboardEvent } from "react";
import { ErrorText, TextField } from "@/components/profile/form/fields";
import { checkEntry, normalizeUrl } from "@/components/profile/form/validation";
import { Button } from "@/components/ui/button";
import { MAX_ENTRIES, type ProfileEntry } from "@/lib/profile";
import { displayUrl } from "@/lib/profile-format";

interface Draft {
  /** `null` = isian baru. */
  index: number | null;
  title: string;
  url: string;
  errors: { title?: string; url?: string };
}

interface EntryEditorProps {
  /** "proyek" atau "sertifikat". */
  noun: string;
  entries: ProfileEntry[];
  onChange: (next: ProfileEntry[]) => void;
  /** Memberi tahu form bahwa ada isian yang belum diselesaikan. */
  onEditingChange: (editing: boolean) => void;
  error?: string;
}

export function EntryEditor({ noun, entries, onChange, onEditingChange, error }: EntryEditorProps) {
  const [draft, setDraft] = useState<Draft | null>(null);

  function open(next: Draft | null) {
    setDraft(next);
    onEditingChange(next !== null);
  }

  function save() {
    if (!draft) return;
    const errors = checkEntry(draft.title, draft.url);
    if (errors.title || errors.url) {
      setDraft({ ...draft, errors });
      return;
    }
    const entry = { title: draft.title.trim(), url: normalizeUrl(draft.url) };
    onChange(
      draft.index === null
        ? [...entries, entry]
        : entries.map((item, i) => (i === draft.index ? entry : item)),
    );
    open(null);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault(); // jangan ikut mengirim form profil
      save();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {entries.length > 0 && (
        <ul>
          {entries.map((entry, i) => (
            <li key={`${entry.title}-${i}`} className="flex items-center gap-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{entry.title}</p>
                {entry.url && (
                  <p className="truncate font-normal text-muted-foreground">{displayUrl(entry.url)}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center font-semibold text-brand-700">
                <button
                  type="button"
                  aria-label={`Ubah ${entry.title}`}
                  disabled={draft !== null}
                  onClick={() => open({ index: i, title: entry.title, url: entry.url ?? "", errors: {} })}
                  className="min-h-9 px-1.5 enabled:hover:underline disabled:opacity-50"
                >
                  Ubah
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  aria-label={`Hapus ${entry.title}`}
                  disabled={draft !== null}
                  onClick={() => onChange(entries.filter((_, other) => other !== i))}
                  className="min-h-9 px-1.5 enabled:hover:underline disabled:opacity-50"
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {draft ? (
        <div
          onKeyDown={handleKeyDown}
          className="flex flex-col gap-3 rounded-xl border border-brand-100 bg-card p-4"
        >
          <TextField
            autoFocus
            label={`Judul ${noun}`}
            required
            maxLength={100}
            value={draft.title}
            error={draft.errors.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
          <TextField
            label="Tautan (opsional)"
            inputMode="url"
            maxLength={500}
            value={draft.url}
            error={draft.errors.url}
            onChange={(event) => setDraft({ ...draft, url: event.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="lg" className="px-3" onClick={() => open(null)}>
              Batal
            </Button>
            <Button type="button" variant="pill" size="lg" className="px-4 font-semibold" onClick={save}>
              {draft.index === null ? "Tambahkan" : "Perbarui"}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="pill-outline"
          size="lg"
          className="self-start px-4 font-semibold"
          disabled={entries.length >= MAX_ENTRIES}
          onClick={() => open({ index: null, title: "", url: "", errors: {} })}
        >
          Tambah {noun}
        </Button>
      )}

      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
