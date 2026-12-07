import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TextLink } from "@/components/dashboard/Panel";
import type { Competition } from "@/data/competitions";
import { LEVEL_LABEL, MODE_LABEL, formatFee, formatShortDate } from "@/lib/competition-format";

export function DeadlineList({ items, loading }: { items: Competition[]; loading: boolean }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight">Deadline terdekat</h2>
        <TextLink href="/lomba">Lihat semua</TextLink>
      </div>
      <div className="rounded-2xl border border-brand-100 bg-card px-2.5 py-1">
        {loading ? (
          <div className="animate-pulse space-y-3 py-3 motion-reduce:animate-none">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-16 rounded-lg bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-3 text-sm font-normal text-muted-foreground">
            Belum ada deadline lomba yang aktif.
          </p>
        ) : (
          <ul className="divide-y divide-brand-100">
            {items.map((item) => {
              // "14 Des" -> ["14", "Des"]
              const [day, month] = formatShortDate(item.deadline).split(" ");
              return (
                <li key={item.id}>
                  <Link
                    href={`/lomba/${item.slug}`}
                    className="flex min-h-[100px] items-center gap-3 rounded-lg px-3 py-2.5 outline-none transition hover:bg-brand-50/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex size-13 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <span className="text-base font-semibold">{day}</span>
                      <span className="text-xs uppercase">{month}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-base font-semibold">{item.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {[item.category?.name, LEVEL_LABEL[item.tingkat]].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="hidden text-sm font-normal text-muted-foreground sm:block">
                      {formatFee(item.fee)} · {MODE_LABEL[item.mode]}
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4.5 shrink-0 text-primary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
