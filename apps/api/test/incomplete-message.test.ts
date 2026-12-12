// Pesan "Lengkapi dulu" untuk admin memakai label Indonesia, bukan nama field schema.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { incompleteMessage } from "../src/lib/errors.js";

describe("pesan lengkapi untuk admin", () => {
  test("nama field schema diganti label Indonesia", () => {
    const schema = z.object({ teamSizeMin: z.number().int().min(2), title: z.string().min(3) });
    const parsed = schema.safeParse({ teamSizeMin: 1, title: "ab" });
    assert.equal(
      incompleteMessage("Lengkapi dulu sebelum disetujui", parsed.error!),
      "Lengkapi dulu sebelum disetujui: jumlah minimal anggota tim, nama lomba",
    );
  });

  test("field yang belum dikenal tetap memakai namanya", () => {
    const schema = z.object({ kolomBaru: z.string().min(1) });
    const parsed = schema.safeParse({ kolomBaru: "" });
    assert.equal(incompleteMessage("Lengkapi dulu", parsed.error!), "Lengkapi dulu: kolomBaru");
  });
});
