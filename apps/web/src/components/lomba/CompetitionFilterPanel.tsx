"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LEVEL_LABEL,
  MODE_LABEL,
  PARTICIPANT_LABEL,
  REGION_LABEL,
  STATUS_LABEL,
  type CompetitionFilters,
} from "@/lib/competition-format";

type FilterKey = keyof CompetitionFilters;

interface FilterGroup {
  key: FilterKey;
  label: string;
  options: [value: string, label: string][];
}

const STATIC_GROUPS: FilterGroup[] = [
  { key: "tingkat", label: "Tingkat", options: Object.entries(LEVEL_LABEL) },
  { key: "fee", label: "Biaya", options: [["free", "Gratis"], ["paid", "Berbayar"]] },
  { key: "mode", label: "Mode", options: Object.entries(MODE_LABEL) },
  { key: "region", label: "Wilayah", options: Object.entries(REGION_LABEL) },
  { key: "tipePeserta", label: "Format", options: Object.entries(PARTICIPANT_LABEL) },
  {
    key: "deadlineDays",
    label: "Deadline",
    options: [["7", "7 hari ke depan"], ["30", "30 hari ke depan"]],
  },
  { key: "sort", label: "Urutan", options: [["deadline", "Deadline terdekat"], ["newest", "Terbaru"]] },
];

interface CompetitionFilterPanelProps {
  categories: string[];
  filters: CompetitionFilters;
  onChange: (filters: CompetitionFilters) => void;
}

export function CompetitionFilterPanel({
  categories,
  filters,
  onChange,
}: CompetitionFilterPanelProps) {
  const [open, setOpen] = useState(false);

  const groups: FilterGroup[] = [
    { key: "status", label: "Status", options: Object.entries(STATUS_LABEL) },
    { key: "category", label: "Kategori", options: categories.map((name) => [name, name]) },
    ...STATIC_GROUPS,
  ];

  const activeCount = Object.keys(filters).filter((key) => key !== "sort").length;
  const Chevron = open ? ChevronUp : ChevronDown;

  function toggle(key: FilterKey, value: string) {
    const next: Record<string, string | undefined> = { ...filters };
    if (next[key] === value) delete next[key];
    else next[key] = value;
    onChange(next as CompetitionFilters);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="secondary"
        aria-expanded={open}
        aria-controls="lomba-filter-panel"
        onClick={() => setOpen((value) => !value)}
        className="gap-2 px-3 font-semibold"
      >
        <Chevron aria-hidden="true" />
        {open ? "Tutup filter" : "Filter & urutkan lomba"}
        {activeCount > 0 && (
          <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
            {activeCount}
          </span>
        )}
      </Button>

      {open && (
        <div
          id="lomba-filter-panel"
          className="flex w-full max-w-xl flex-col gap-3 rounded-2xl border border-brand-100 bg-card p-3 shadow-sm"
        >
          {groups.map((group) => (
            <fieldset key={group.key}>
              <legend className="mb-1.5 text-sm font-semibold">{group.label}</legend>
              <div className="flex flex-wrap gap-1.5">
                {group.options.map(([value, label]) => {
                  const selected = (filters[group.key] ?? (group.key === "sort" ? "deadline" : "")) === value;
                  return (
                    <Button
                      key={value}
                      variant={selected ? "pill" : "pill-muted"}
                      size="lg"
                      aria-pressed={selected}
                      onClick={() => toggle(group.key, value)}
                      className="px-3"
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="pill-outline" size="lg" className="px-4" onClick={() => onChange({})}>
              Reset filter
            </Button>
            <Button variant="pill" size="lg" className="px-4" onClick={() => setOpen(false)}>
              Selesai
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
