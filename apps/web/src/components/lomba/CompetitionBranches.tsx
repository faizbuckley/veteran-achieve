"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CompetitionBranch } from "@/data/competitions";
import {
  MODE_LABEL,
  formatFee,
  formatLongDate,
  formatRupiah,
  formatTeam,
} from "@/lib/competition-format";

export function CompetitionBranches({ branches }: { branches: CompetitionBranch[] }) {
  const [selected, setSelected] = useState(0);
  const branch = branches[selected] ?? branches[0];
  const team = formatTeam(branch);

  const facts = [
    ["Deadline cabang", formatLongDate(branch.deadline)],
    ["Biaya", formatFee(branch.fee)],
    ["Hadiah", branch.prizePool ? formatRupiah(branch.prizePool) : "Tidak disebutkan"],
  ];

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-6">
      <h2 className="text-2xl font-bold tracking-tight">Cabang lomba</h2>
      <div className="flex flex-wrap gap-2">
        {branches.map((entry, index) => (
          <Button
            key={entry.name}
            variant={index === selected ? "pill" : "pill-outline"}
            size="lg"
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
            className="px-4 font-semibold"
          >
            {entry.name}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="flex flex-col gap-4 border-t border-brand-100 pt-4">
        <div>
          <h3 className="text-base font-semibold">{branch.name}</h3>
          <p className="text-sm font-normal text-muted-foreground">
            {branch.tipePeserta === "TIM" ? `${team} orang` : team} · {MODE_LABEL[branch.mode]}
          </p>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-base font-semibold">{label}</dt>
              <dd className="mt-1 text-sm font-normal text-muted-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
