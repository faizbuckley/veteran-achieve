"use client";

import { Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBookmarks } from "@/hooks/useBookmarks";
import { cn } from "@/lib/utils";

interface BookmarkButtonProps {
  competitionId: string;
  title: string;
  variant?: "card" | "outline";
}

export function BookmarkButton({ competitionId, title, variant = "card" }: BookmarkButtonProps) {
  const { status, isSaved, isPending, toggle } = useBookmarks();
  const saved = isSaved(competitionId);
  const pending = isPending(competitionId);
  const Icon = saved ? Check : Bookmark;

  return (
    <Button
      variant={variant === "outline" ? "pill-outline" : "ghost"}
      size={variant === "outline" ? "lg" : undefined}
      onClick={() => void toggle(competitionId)}
      disabled={status !== "ready" || pending}
      aria-pressed={saved}
      aria-label={saved ? `Hapus ${title} dari bookmark` : `Simpan ${title} ke bookmark`}
      className={cn("gap-2 px-3 font-semibold", variant === "outline" ? "px-4 text-primary" : "text-brand-700")}
    >
      <Icon aria-hidden="true" />
      {pending ? (saved ? "Menghapus…" : "Menyimpan…") : saved ? "Tersimpan" : "Simpan"}
    </Button>
  );
}
