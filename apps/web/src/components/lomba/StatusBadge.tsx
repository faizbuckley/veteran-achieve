import { Calendar } from "lucide-react";
import { STATUS_LABEL, type CompetitionStatus } from "@/lib/competition-format";
import { cn } from "@/lib/utils";

const TONE: Record<CompetitionStatus, string> = {
  open: "bg-brand-50 text-brand-700",
  closing: "bg-amber-100 text-amber-900",
  upcoming: "bg-sky-100 text-sky-900",
  closed: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: CompetitionStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        TONE[status],
      )}
    >
      <Calendar aria-hidden="true" className="size-3.5" />
      {STATUS_LABEL[status]}
    </span>
  );
}
