import type { Metadata } from "next";
import { AjukanLombaView } from "@/components/ajukan-lomba/AjukanLombaView";

export const metadata: Metadata = {
  title: "Ajukan lomba | Veteran Achieve",
  description: "Kirim lomba mahasiswa untuk ditinjau admin dan ditampilkan di Veteran Achieve.",
};

export default function AjukanLombaPage() {
  return <AjukanLombaView />;
}
