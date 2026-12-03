-- AlterTable
ALTER TABLE "Lobby" ADD COLUMN     "expiredSinceResponse" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Mentor" ADD COLUMN     "veteranPrice" INTEGER;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "refId" TEXT;

-- CreateTable
CREATE TABLE "LobbyMessage" (
    "id" TEXT NOT NULL,
    "lobbyId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LobbyMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LobbyMessage_lobbyId_createdAt_idx" ON "LobbyMessage"("lobbyId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_type_refId_idx" ON "Notification"("userId", "type", "refId");

-- AddForeignKey
ALTER TABLE "LobbyMessage" ADD CONSTRAINT "LobbyMessage_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES "Lobby"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LobbyMessage" ADD CONSTRAINT "LobbyMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

