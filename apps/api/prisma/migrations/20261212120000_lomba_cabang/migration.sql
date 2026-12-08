-- CreateTable
CREATE TABLE "KegiatanTrack" (
    "id" TEXT NOT NULL,
    "kegiatanId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT NOT NULL DEFAULT '',
    "minMembers" INTEGER NOT NULL,
    "maxMembers" INTEGER NOT NULL,
    "slotTim" INTEGER,
    "fee" INTEGER NOT NULL DEFAULT 0,
    "prizePool" INTEGER,
    "guidebookUrl" TEXT,
    "requirements" TEXT,
    "deadline" TIMESTAMP(3),
    "mode" "Mode",
    "region" "Region",
    "registerUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KegiatanTrack_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KegiatanTrack_kegiatanId_idx" ON "KegiatanTrack"("kegiatanId");

-- CreateIndex
CREATE UNIQUE INDEX "KegiatanTrack_kegiatanId_name_key" ON "KegiatanTrack"("kegiatanId", "name");

-- AddForeignKey
ALTER TABLE "KegiatanTrack" ADD CONSTRAINT "KegiatanTrack_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES "Kegiatan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: setiap lomba LOMBA mendapat satu cabang default bernama sama dengan lomba (FR-79).
INSERT INTO "KegiatanTrack" ("id", "kegiatanId", "name", "description", "minMembers", "maxMembers", "fee", "prizePool", "guidebookUrl", "requirements", "deadline", "mode", "region", "registerUrl")
SELECT 'trk_' || md5(k."id"), k."id", k."title", '',
       COALESCE(k."teamSizeMin", 2), COALESCE(k."teamSizeMax", 2), k."fee", k."prizePool", k."guidebookUrl",
       k."requirements", k."deadline", k."mode", k."region", k."registerUrl"
FROM "Kegiatan" k
WHERE k."jenis" = 'LOMBA';

-- AlterTable: tambah kolom dulu sebagai nullable, isi dari cabang default lomba induk, baru dikunci.
ALTER TABLE "Lobby" ADD COLUMN "trackId" TEXT;

UPDATE "Lobby" l
SET "trackId" = t."id"
FROM "KegiatanTrack" t
WHERE t."kegiatanId" = l."kegiatanId";

ALTER TABLE "Lobby" ALTER COLUMN "trackId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Lobby" ADD CONSTRAINT "Lobby_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "KegiatanTrack"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
