-- CreateEnum
CREATE TYPE "KickReason" AS ENUM ('TIDAK_AKTIF', 'TIDAK_COCOK', 'TIDAK_KOMITMEN', 'LAINNYA');

-- CreateEnum
CREATE TYPE "LobbyLogType" AS ENUM ('EDIT', 'KICK');

-- AlterTable
ALTER TABLE "LobbyMember" ADD COLUMN     "kickNote" TEXT,
ADD COLUMN     "kickReason" "KickReason";

-- CreateTable
CREATE TABLE "LobbyLog" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "type" "LobbyLogType" NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LobbyLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LobbyLog_lobbyId_createdAt_idx" ON "LobbyLog"("lobbyId", "createdAt");

-- AddForeignKey
ALTER TABLE "LobbyLog" ADD CONSTRAINT "LobbyLog_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "Lobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LobbyLog" ADD CONSTRAINT "LobbyLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

