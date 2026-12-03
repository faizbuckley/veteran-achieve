"use client";

import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BookmarkButtonProps {
  title: string;
  saved: boolean;
  onToggle: () => void;
}

export function BookmarkButton({ title, saved, onToggle }: BookmarkButtonProps) {
  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={`Simpan ${title}`}
      className="gap-2 px-3 font-semibold text-brand-700"
    >
      <Bookmark aria-hidden="true" className={saved ? "fill-current" : undefined} />
      {saved ? "Tersimpan" : "Simpan"}
    </Button>
  );
}
