import type { Metadata } from "next";
import { SeminarList } from "@/components/seminar/SeminarList";

export const metadata: Metadata = {
  title: "Seminar — Veteran Achieve",
};

export default function SeminarPage() {
  return <SeminarList />;
}
