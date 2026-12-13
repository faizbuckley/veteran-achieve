import type { Metadata } from "next";
import { HonorView } from "@/components/mentor-portal/HonorView";

export const metadata: Metadata = {
  title: "Honor Mentor — Veteran Achieve",
};

export default function MentorHonorPage() {
  return <HonorView />;
}
