-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('MENUNGGU_KONFIRMASI_EMAIL', 'MENUNGGU', 'DISETUJUI', 'DITOLAK');

-- CreateTable
CREATE TABLE "CompetitionSubmission" (
    "id" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'MENUNGGU_KONFIRMASI_EMAIL',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "organization" TEXT,
    "workEmail" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "tingkat" "Tingkat" NOT NULL,
    "description" TEXT NOT NULL,
    "registrationOpenAt" TIMESTAMP(3) NOT NULL,
    "announcementAt" TIMESTAMP(3) NOT NULL,
    "timeline" JSONB,
    "instagramUrl" TEXT,
    "emailTokenHash" TEXT NOT NULL,
    "emailTokenExpiresAt" TIMESTAMP(3) NOT NULL,
    "resubmitTokenHash" TEXT,
    "resubmitTokenExpiresAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "rejectReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompetitionSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionTrack" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT NOT NULL DEFAULT '',
    "requirements" TEXT NOT NULL,
    "minMembers" INTEGER NOT NULL,
    "maxMembers" INTEGER NOT NULL,
    "slotTim" INTEGER,
    "fee" INTEGER NOT NULL DEFAULT 0,
    "prizePool" INTEGER,
    "mode" "Mode" NOT NULL,
    "region" "Region",
    "deadline" TIMESTAMP(3) NOT NULL,
    "registerUrl" TEXT NOT NULL,
    "guidebookUrl" TEXT,

    CONSTRAINT "SubmissionTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionFile" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionFile_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Kegiatan" ADD COLUMN "submissionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "CompetitionSubmission_emailTokenHash_key" ON "CompetitionSubmission"("emailTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "CompetitionSubmission_resubmitTokenHash_key" ON "CompetitionSubmission"("resubmitTokenHash");

-- CreateIndex
CREATE INDEX "CompetitionSubmission_workEmail_createdAt_idx" ON "CompetitionSubmission"("workEmail", "createdAt");

-- CreateIndex
CREATE INDEX "CompetitionSubmission_status_idx" ON "CompetitionSubmission"("status");

-- CreateIndex
CREATE INDEX "SubmissionTrack_submissionId_idx" ON "SubmissionTrack"("submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionTrack_submissionId_name_key" ON "SubmissionTrack"("submissionId", "name");

-- CreateIndex
CREATE INDEX "SubmissionFile_submissionId_idx" ON "SubmissionFile"("submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "Kegiatan_submissionId_key" ON "Kegiatan"("submissionId");

-- AddForeignKey
ALTER TABLE "SubmissionTrack" ADD CONSTRAINT "SubmissionTrack_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "CompetitionSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionFile" ADD CONSTRAINT "SubmissionFile_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "CompetitionSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kegiatan" ADD CONSTRAINT "Kegiatan_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "CompetitionSubmission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
