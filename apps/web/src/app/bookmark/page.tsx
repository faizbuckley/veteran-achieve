import type { Metadata } from "next";
import { BookmarkView } from "@/components/bookmark/BookmarkView";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Bookmark — Veteran Achieve",
};

export default function BookmarkPage() {
  return (
    <AppLayout backdrop={<MembershipBackdrop />}>
      <BookmarkView />
    </AppLayout>
  );
}
