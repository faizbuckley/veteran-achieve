-- CreateEnum
CREATE TYPE "MentorTier" AS ENUM ('BUDDY', 'ACE', 'VETERAN');

-- AlterTable: bidang sebelumnya satu nilai; dipindah ke daftar tanpa kehilangan data
ALTER TABLE "MentorApplication" ADD COLUMN "fields" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "MentorApplication" SET "fields" = ARRAY["field"];
ALTER TABLE "MentorApplication" DROP COLUMN "field";

-- AlterTable
ALTER TABLE "MentorApplication" ADD COLUMN "proofUrl" TEXT,
ADD COLUMN "tier" "MentorTier",
ADD COLUMN "weeklyQuota" INTEGER,
ALTER COLUMN "cvUrl" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Mentor" ADD COLUMN "tier" "MentorTier" NOT NULL DEFAULT 'BUDDY',
ADD COLUMN "weeklyQuota" INTEGER NOT NULL DEFAULT 0;
