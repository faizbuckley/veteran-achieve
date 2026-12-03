// Data dummy seminar. Nama kolom mengikuti GET /kegiatan?jenis=SEMINAR.
export interface Seminar {
  id: string;
  title: string;
  startsAt: string;
}

/** Tanggal relatif terhadap `now` supaya selalu "mendatang". */
export function buildDummySeminars(now: Date): Seminar[] {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(now.getTime() + 17 * 86_400_000),
  );
  return [
    { id: "dummy-menyusun-pitch-deck", title: "Menyusun Pitch Deck", startsAt: `${day}T09:00:00+07:00` },
  ];
}
