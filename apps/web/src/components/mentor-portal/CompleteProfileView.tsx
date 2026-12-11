"use client";

import Link from "next/link";
import { Badge, MentorHeading } from "@/components/mentor-dashboard/parts";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import type { MentorChecklist, OwnMentor } from "@/lib/mentor-dashboard";
import { getMentorProfile } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { BUTTON, CARD, PortalPage, QueryBoundary } from "./parts";

const SM_SECONDARY =
  "inline-flex min-h-10 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-4 text-sm font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

interface Item {
  key: string;
  label: string;
  href: string;
  done: boolean;
  note?: string;
}

function items(checklist: MentorChecklist, bankComplete: boolean): Item[] {
  return [
    { key: "quota", label: "Kapasitas mingguan", href: "/mentor/ketersediaan#judul-kapasitas", done: checklist.weeklyQuota },
    { key: "slot", label: "Jadwal ketersediaan", href: "/mentor/ketersediaan", done: checklist.availability },
    { key: "topic", label: "Topik Sesi Ideate dan Review", href: "/mentor/ketersediaan#judul-topik", done: checklist.topics },
    { key: "meet", label: "Link video call", href: "/mentor/profil#judul-rekening", done: checklist.meetUrl },
    { key: "comp", label: "Lomba yang dikuasai", href: "/mentor/lomba", done: checklist.competitions },
    {
      key: "bank",
      label: "Rekening untuk honor",
      href: "/mentor/profil#judul-rekening",
      done: bankComplete,
      note: "Dibutuhkan untuk transfer honor. Tidak memengaruhi tampil di Cari Mentor.",
    },
  ];
}

export function CompleteProfileView() {
  return (
    <PortalPage>
      {(mentor) => (
        <>
          <MentorHeading
            title="Lengkapi profil mentor"
            description="Profilmu bisa tampil di Cari Mentor setelah semua item wajib lengkap."
          />
          <Checklist mentor={mentor} />
        </>
      )}
    </PortalPage>
  );
}

function Checklist({ mentor }: { mentor: OwnMentor }) {
  const query = useMentorQuery(getMentorProfile);
  return (
    <QueryBoundary query={query}>
      {(profile) => {
        const list = items(mentor.checklist, profile.bankComplete);
        const listed = list.filter((i) => i.key !== "bank").every((i) => i.done);
        return (
          <section aria-labelledby="judul-checklist" className={cn(CARD, "flex flex-col gap-2 p-4")}>
            <h2 id="judul-checklist" className="text-base leading-6 font-semibold text-[#1c1316]">
              {listed
                ? "Semua item wajib sudah lengkap. Profilmu tampil di Cari Mentor."
                : "Lengkapi semua item wajib untuk tampil di Cari Mentor."}
            </h2>
            <ul className="flex flex-col">
              {list.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-base leading-6 font-semibold text-[#1c1316]">{item.label}</p>
                    {item.note && <p className="text-xs leading-4 font-medium text-[#7d6a70]">{item.note}</p>}
                  </div>
                  <Badge tone={item.done ? "brand" : "warn"}>{item.done ? "Lengkap" : "Belum lengkap"}</Badge>
                  <Link href={item.href} className={SM_SECONDARY}>
                    Atur
                  </Link>
                </li>
              ))}
            </ul>
            <div>
              <Link href="/mentor" className={cn(BUTTON.primary, "min-h-10 px-4 text-sm")}>
                Simpan dan buka dashboard
              </Link>
            </div>
          </section>
        );
      }}
    </QueryBoundary>
  );
}
