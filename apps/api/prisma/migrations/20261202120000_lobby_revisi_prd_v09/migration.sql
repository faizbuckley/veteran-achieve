-- CreateEnum
CREATE TYPE "ParticipantStatus" AS ENUM ('LOOKING', 'SOLO');

-- AlterEnum
ALTER TYPE "LobbyStatus" ADD VALUE 'READY';

-- AlterEnum
ALTER TYPE "MemberStatus" ADD VALUE 'EXPIRED';

-- AlterTable
ALTER TABLE "LobbyMember" ADD COLUMN     "note" TEXT,
ADD COLUMN     "rejectReason" TEXT;

-- CreateTable
CREATE TABLE "KegiatanParticipant" (
    "id" TEXT NOT NULL,
    "kegiatanId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ParticipantStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KegiatanParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KegiatanParticipant_kegiatanId_status_idx" ON "KegiatanParticipant"("kegiatanId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "KegiatanParticipant_kegiatanId_userId_key" ON "KegiatanParticipant"("kegiatanId", "userId");

-- AddForeignKey
ALTER TABLE "KegiatanParticipant" ADD CONSTRAINT "KegiatanParticipant_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KegiatanParticipant" ADD CONSTRAINT "KegiatanParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

