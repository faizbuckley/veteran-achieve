-- Form apply mentor tidak lagi meminta jadwal dan link video call (PRD v0.12, FR-50).
-- Kolom dipertahankan (nullable) supaya data pengajuan lama tidak hilang.
ALTER TABLE "MentorApplication" ALTER COLUMN "availability" DROP NOT NULL;
ALTER TABLE "MentorApplication" ALTER COLUMN "meetUrl" DROP NOT NULL;
