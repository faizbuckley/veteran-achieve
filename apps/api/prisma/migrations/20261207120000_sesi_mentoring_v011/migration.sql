-- CreateEnum
CREATE TYPE "SessionState" AS ENUM ('MENUNGGU_MENTOR', 'USULAN_WAKTU', 'TERKONFIRMASI', 'SELESAI', 'HANGUS');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('BELUM_DIBAYAR', 'SUDAH_DIBAYAR');

-- CreateEnum
CREATE TYPE "VoteChoice" AS ENUM ('LANJUT', 'BUBAR');

-- AlterEnum
BEGIN;
CREATE TYPE "MentoringStatus_new" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'COMPLETED', 'HANGUS');
ALTER TABLE "public"."Mentoring" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Mentoring" ALTER COLUMN "status" TYPE "MentoringStatus_new" USING ("status"::text::"MentoringStatus_new");
ALTER TYPE "MentoringStatus" RENAME TO "MentoringStatus_old";
ALTER TYPE "MentoringStatus_new" RENAME TO "MentoringStatus";
DROP TYPE "public"."MentoringStatus_old";
ALTER TABLE "Mentoring" ALTER COLUMN "status" SET DEFAULT 'PENDING_PAYMENT';
COMMIT;

-- DropForeignKey
ALTER TABLE "Mentoring" DROP CONSTRAINT "Mentoring_kegiatanId_fkey";

-- DropIndex
DROP INDEX "Mentoring_kegiatanId_idx";

-- AlterTable
ALTER TABLE "LobbyMember" ADD COLUMN     "vote" "VoteChoice";

-- AlterTable
ALTER TABLE "Mentor" ADD COLUMN     "paused" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reason" TEXT,
ADD COLUMN     "topic1Key" TEXT,
ADD COLUMN     "topic1Note" TEXT,
ADD COLUMN     "topic2Key" TEXT,
ADD COLUMN     "topic2Note" TEXT;

-- AlterTable
ALTER TABLE "Mentoring" ADD COLUMN     "buyerNote" TEXT,
ADD COLUMN     "buyerNoteUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "messageDeadline" TIMESTAMP(3),
ALTER COLUMN "lobbyId" DROP NOT NULL,
ALTER COLUMN "kegiatanId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MentoringSession" DROP COLUMN "honorPaidAt",
DROP COLUMN "status",
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "honor" INTEGER,
ADD COLUMN     "meetUrl" TEXT,
ADD COLUMN     "payoutId" TEXT,
ADD COLUMN     "proposedSlotId" TEXT,
ADD COLUMN     "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "respondBy" TIMESTAMP(3),
ADD COLUMN     "state" "SessionState" NOT NULL DEFAULT 'MENUNGGU_MENTOR';

-- DropEnum
DROP TYPE "SessionStatus";

-- CreateTable
CREATE TABLE "MentorPayout" (
    "id" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "gross" INTEGER NOT NULL,
    "platformFee" INTEGER NOT NULL,
    "honorTotal" INTEGER NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'BELUM_DIBAYAR',
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "MentorPayout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MentorPayout_mentorId_periodStart_key" ON "MentorPayout"("mentorId", "periodStart");

-- CreateIndex
CREATE INDEX "Mentoring_createdById_idx" ON "Mentoring"("createdById");

-- CreateIndex
CREATE INDEX "MentoringSession_payoutId_idx" ON "MentoringSession"("payoutId");

-- AddForeignKey
ALTER TABLE "MentoringSession" ADD CONSTRAINT "MentoringSession_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "MentorPayout"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mentoring" ADD CONSTRAINT "Mentoring_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorPayout" ADD CONSTRAINT "MentorPayout_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "Mentor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

