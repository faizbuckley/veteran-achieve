-- CreateEnum
CREATE TYPE "MentoringStatus" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "MentoringStage" AS ENUM ('IDE', 'REVIEW');

-- CreateEnum
CREATE TYPE "ReportKind" AS ENUM ('REGISTERED', 'STAGE', 'RESULT');

-- CreateEnum
CREATE TYPE "ResultRank" AS ENUM ('JUARA_1', 'JUARA_2', 'JUARA_3', 'HARAPAN', 'FINALIS', 'PESERTA');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- DropForeignKey
ALTER TABLE "MentoringSession" DROP CONSTRAINT "MentoringSession_lobbyId_fkey";

-- DropForeignKey
ALTER TABLE "MentoringSession" DROP CONSTRAINT "MentoringSession_subscriptionId_fkey";

-- DropIndex
DROP INDEX "MentoringSession_subscriptionId_status_idx";

-- AlterTable
ALTER TABLE "MentoringSession" DROP COLUMN "lobbyId",
DROP COLUMN "subscriptionId",
ADD COLUMN     "honorPaidAt" TIMESTAMP(3),
ADD COLUMN     "mentoringId" TEXT NOT NULL,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "stage" "MentoringStage" NOT NULL;

-- CreateTable
CREATE TABLE "Mentoring" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "kegiatanId" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "tier" "MentorTier" NOT NULL,
    "price" INTEGER NOT NULL,
    "status" "MentoringStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "createdById" TEXT NOT NULL,
    "activatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mentoring_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MentorCompetition" (
    "id" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "kegiatanId" TEXT NOT NULL,

    CONSTRAINT "MentorCompetition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamReport" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "kegiatanId" TEXT NOT NULL,
    "kind" "ReportKind" NOT NULL,
    "stageName" TEXT,
    "rank" "ResultRank",
    "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
    "reportedById" TEXT NOT NULL,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReportFile" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "ReportFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Mentoring_lobbyId_key" ON "Mentoring"("lobbyId");

-- CreateIndex
CREATE INDEX "Mentoring_kegiatanId_idx" ON "Mentoring"("kegiatanId");

-- CreateIndex
CREATE INDEX "Mentoring_mentorId_idx" ON "Mentoring"("mentorId");

-- CreateIndex
CREATE INDEX "MentorCompetition_kegiatanId_idx" ON "MentorCompetition"("kegiatanId");

-- CreateIndex
CREATE UNIQUE INDEX "MentorCompetition_mentorId_kegiatanId_key" ON "MentorCompetition"("mentorId", "kegiatanId");

-- CreateIndex
CREATE INDEX "TeamReport_lobbyId_kind_idx" ON "TeamReport"("lobbyId", "kind");

-- CreateIndex
CREATE INDEX "TeamReport_status_idx" ON "TeamReport"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReportFile_reportId_key" ON "ReportFile"("reportId");

-- CreateIndex
CREATE INDEX "MentoringSession_mentorId_idx" ON "MentoringSession"("mentorId");

-- CreateIndex
CREATE UNIQUE INDEX "MentoringSession_mentoringId_stage_key" ON "MentoringSession"("mentoringId", "stage");

-- AddForeignKey
ALTER TABLE "MentoringSession" ADD CONSTRAINT "MentoringSession_mentoringId_fkey" FOREIGN KEY ("mentoringId") REFERENCES "Mentoring"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mentoring" ADD CONSTRAINT "Mentoring_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "Lobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mentoring" ADD CONSTRAINT "Mentoring_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mentoring" ADD CONSTRAINT "Mentoring_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "Mentor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mentoring" ADD CONSTRAINT "Mentoring_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorCompetition" ADD CONSTRAINT "MentorCompetition_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "Mentor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorCompetition" ADD CONSTRAINT "MentorCompetition_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamReport" ADD CONSTRAINT "TeamReport_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "Lobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamReport" ADD CONSTRAINT "TeamReport_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamReport" ADD CONSTRAINT "TeamReport_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportFile" ADD CONSTRAINT "ReportFile_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "TeamReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

