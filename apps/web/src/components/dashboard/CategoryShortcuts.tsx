import { Code2, FileText, Lightbulb, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { name: "Desain UI/UX", icon: Lightbulb, tone: "bg-brand-50" },
  { name: "Hackathon", icon: Code2, tone: "bg-background" },
  { name: "Bisnis", icon: Trophy, tone: "bg-amber-50" },
  { name: "Data", icon: FileText, tone: "bg-brand-50" },
];

interface CategoryShortcutsProps {
  selected: string | undefined;
  onSelect: (category: string) => void;
}

export function CategoryShortcuts({ selected, onSelect }: CategoryShortcutsProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold tracking-tight">Jelajahi kategori</h2>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {CATEGORIES.map(({ name, icon: Icon, tone }) => (
          <button
            key={name}
            type="button"
            onClick={() => onSelect(name)}
            aria-pressed={selected === name}
            className="flex min-h-[58px] cursor-pointer items-center gap-2 rounded-2xl border border-brand-100 bg-card p-2.5 text-left text-sm font-semibold outline-none transition hover:border-brand-300 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-brand-50"
          >
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tone)}>
              <Icon aria-hidden="true" className="size-5 text-primary" />
            </span>
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
