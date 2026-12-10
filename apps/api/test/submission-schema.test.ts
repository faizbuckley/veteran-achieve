import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail, submissionInput } from "../src/schemas/submission.js";

const track = (overrides: Record<string, unknown> = {}) => ({
  name: "UI/UX Design",
  description: "",
  requirements: "Mahasiswa aktif",
  minMembers: 2,
  maxMembers: 4,
  fee: 0,
  mode: "ONLINE",
  deadline: "2027-01-31",
  registerUrl: "https://example.com/daftar",
  ...overrides,
});

const body = (overrides: Record<string, unknown> = {}) => ({
  firstName: "Budi",
  lastName: "Santoso",
  company: "PT Contoh",
  workEmail: "Budi@Kantor.co.id ",
  phone: "0812-3456-7890",
  title: "Lomba Desain Antarmuka",
  organizer: "Himpunan Informatika",
  tingkat: "NASIONAL",
  description: "Lomba desain antarmuka untuk mahasiswa.",
  registrationOpenAt: "2026-12-20",
  announcementAt: "2027-02-15",
  tracks: [track()],
  ...overrides,
});

const issuesOf = (value: unknown) => {
  const result = submissionInput.safeParse(value);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
};

describe("pengajuan lomba: email (FR-78)", () => {
  test("email dinormalkan ke huruf kecil dan tanpa spasi", () => {
    assert.equal(normalizeEmail(" Budi@Kantor.CO.id "), "budi@kantor.co.id");
    const result = submissionInput.parse(body());
    assert.equal(result.workEmail, "budi@kantor.co.id");
  });

  test("email pribadi diterima (aturan domain dilepas untuk UAS)", () => {
    assert.ok(!issuesOf(body({ workEmail: "budi@gmail.com" })).includes("workEmail"));
  });

  test("email tidak valid ditolak", () => {
    assert.ok(issuesOf(body({ workEmail: "bukan-email" })).includes("workEmail"));
  });
});

describe("pengajuan lomba: cabang (FR-79)", () => {
  test("minimal satu cabang", () => {
    assert.ok(issuesOf(body({ tracks: [] })).includes("tracks"));
  });

  test("minimal anggota tidak boleh lebih besar dari maksimal", () => {
    assert.ok(issuesOf(body({ tracks: [track({ minMembers: 5, maxMembers: 3 })] })).includes("tracks.0.minMembers"));
  });

  test("cabang tim (maksimal > 1) wajib minimal 2 anggota, sama seperti aturan lomba tim", () => {
    assert.ok(issuesOf(body({ tracks: [track({ minMembers: 1, maxMembers: 3 })] })).includes("tracks.0.minMembers"));
    assert.deepEqual(issuesOf(body({ tracks: [track({ minMembers: 2, maxMembers: 3 })] })), []);
  });

  test("cabang individu boleh 1 sampai 1 anggota", () => {
    assert.deepEqual(issuesOf(body({ tracks: [track({ minMembers: 1, maxMembers: 1 })] })), []);
  });

  test("nama cabang ganda dalam satu pengajuan ditolak, huruf besar kecil diabaikan", () => {
    const paths = issuesOf(body({ tracks: [track({ name: "Final" }), track({ name: "final" })] }));
    assert.ok(paths.includes("tracks.1.name"));
  });

  test("format offline wajib wilayah", () => {
    assert.ok(issuesOf(body({ tracks: [track({ mode: "OFFLINE" })] })).includes("tracks.0.region"));
    assert.deepEqual(issuesOf(body({ tracks: [track({ mode: "OFFLINE", region: "JAWA" })] })), []);
  });

  test("nomor WhatsApp tidak valid ditolak", () => {
    assert.ok(issuesOf(body({ phone: "123" })).includes("phone"));
  });
});
