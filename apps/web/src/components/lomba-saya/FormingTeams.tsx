import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { myLobbyStatusLabel, type MyLobby } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

/** Tim yang belum terkunci, termasuk undangan dan permintaan yang menunggu. */
export function FormingTeams({ lobbies }: { lobbies: MyLobby[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-card p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-medium">Tim &amp; undangan</h2>
        <p className="text-sm font-normal text-muted-foreground">
          Masuk daftar lomba di atas setelah timnya dikunci ketua.
        </p>
      </div>
      <ul className="divide-y divide-brand-100">
        {lobbies.map((lobby) => {
          const invited = lobby.me.status === "PENDING" && lobby.me.origin === "INVITE";
          return (
            <li key={lobby.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                <p className="text-base font-semibold break-words">{lobby.teamName}</p>
                <p className="text-sm font-normal text-muted-foreground">
                  {[
                    lobby.kegiatan.title,
                    lobby.me.status === "ACCEPTED" && (lobby.me.isHost ? "Ketua" : "Anggota"),
                    `${lobby.filledSlots}/${lobby.slots} slot terisi`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                {myLobbyStatusLabel(lobby)}
              </span>
              <Link
                href={`/cari-tim/${lobby.id}`}
                aria-label={`${invited ? "Jawab undangan" : "Buka lobby"} ${lobby.teamName}`}
                className={cn(
                  buttonVariants({ variant: invited ? "pill" : "pill-outline", size: "lg" }),
                  "px-4 font-semibold",
                )}
              >
                {invited ? "Jawab undangan" : "Buka lobby"}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
