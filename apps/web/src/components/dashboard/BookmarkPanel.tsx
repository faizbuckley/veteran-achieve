import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { Panel, TextLink } from "@/components/dashboard/Panel";
import type { Competition } from "@/data/competitions";
import { formatLongDate } from "@/lib/competition-format";

export function BookmarkPanel({ items }: { items: Competition[] }) {
  return (
    <Panel title="Bookmark" action={<TextLink href="/bookmark">Lihat semua</TextLink>}>
      {items.length === 0 ? (
        <p className="text-sm font-normal text-muted-foreground">Belum ada bookmark</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.slice(0, 3).map((item) => (
            <li key={item.id}>
              <Link
                href={`/lomba/${item.slug}`}
                className="flex items-center gap-2 rounded-lg outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50">
                  <Bookmark aria-hidden="true" className="size-5 text-primary" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold">{item.title}</span>
                  {/* Tahun dibuang: "16 Desember 2026" -> "16 Desember" */}
                  <span className="text-xs text-muted-foreground">
                    Tutup {formatLongDate(item.deadline).replace(/ \d{4}$/, "")}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
