-- CreateEnum
CREATE TYPE "MentorFileKind" AS ENUM ('PHOTO', 'CV', 'PROOF');

-- AlterTable
ALTER TABLE "MentorApplication" DROP COLUMN "cvUrl",
DROP COLUMN "photoUrl",
DROP COLUMN "proofUrl";

-- CreateTable
CREATE TABLE "MentorFile" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "kind" "MentorFileKind" NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MentorFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MentorFile_applicationId_kind_key" ON "MentorFile"("applicationId", "kind");

-- AddForeignKey
ALTER TABLE "MentorFile" ADD CONSTRAINT "MentorFile_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "MentorApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

