// Input untuk direktori, slot, paket, booking, dan ulasan mentoring (FR-24 sampai FR-28, FR-65, FR-73).
import { z } from "zod";
import { pageQuery } from "./pagination.js";

const id = z.string().min(1);

export const mentorListQuery = pageQuery.extend({
  kegiatanId: id.optional(),
});

export const competitionsInput = z.strictObject({
  kegiatanIds: z.array(id).max(50, "Maksimal 50 lomba"),
});

const SLOT_MIN = 30 * 60_000;
const SLOT_MAX = 4 * 60 * 60_000;

export const slotInput = z
  .strictObject({
    startsAt: z.coerce.date({ error: "Tanggal tidak valid" }),
    endsAt: z.coerce.date({ error: "Tanggal tidak valid" }),
  })
  .superRefine((value, ctx) => {
    const issue = (path: "startsAt" | "endsAt", message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (value.startsAt.getTime() <= Date.now()) issue("startsAt", "Harus di masa depan");
    const length = value.endsAt.getTime() - value.startsAt.getTime();
    if (length < SLOT_MIN || length > SLOT_MAX) issue("endsAt", "Durasi slot 30 menit sampai 4 jam");
  });

export const sessionInput = z.strictObject({
  stage: z.enum(["IDE", "REVIEW"], { error: "Pilih tahap: ide atau review" }),
  slotId: id,
});

export const reviewInput = z.strictObject({
  rating: z.coerce.number().int("Harus bilangan bulat").min(1, "Nilai 1 sampai 5").max(5, "Nilai 1 sampai 5"),
  review: z.string().trim().max(1000).optional(),
});

export const purchaseInput = z.strictObject({ mentorId: id });

export const honorQuery = pageQuery;

export const priceInput = z.strictObject({
  price: z.coerce.number().int("Harus bilangan bulat"),
});
