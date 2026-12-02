-- CreateEnum
CREATE TYPE "Region" AS ENUM ('JABODETABEK', 'JAWA', 'LUAR_JAWA');

-- AlterTable
ALTER TABLE "Kegiatan" DROP COLUMN "prize",
ADD COLUMN     "announcementAt" TIMESTAMP(3),
ADD COLUMN     "guidebookUrl" TEXT,
ADD COLUMN     "prizePool" INTEGER,
ADD COLUMN     "region" "Region",
ADD COLUMN     "registrationOpenAt" TIMESTAMP(3),
ADD COLUMN     "requirements" TEXT,
ADD COLUMN     "teamSizeMin" INTEGER,
ADD COLUMN     "timeline" JSONB;

-- AlterTable
ALTER TABLE "SkillProfile" ADD COLUMN     "certificates" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "projects" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "specialties" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Kegiatan_region_idx" ON "Kegiatan"("region");

