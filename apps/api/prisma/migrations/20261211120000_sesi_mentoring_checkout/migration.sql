-- AlterEnum
ALTER TYPE "MentoringStatus" ADD VALUE 'DIBATALKAN';

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "discount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "mentoringId" TEXT,
ALTER COLUMN "planId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MentoringCoupon" ADD COLUMN     "usedByTransactionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_mentoringId_key" ON "Transaction"("mentoringId");

-- CreateIndex
CREATE UNIQUE INDEX "MentoringCoupon_usedByTransactionId_key" ON "MentoringCoupon"("usedByTransactionId");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_mentoringId_fkey" FOREIGN KEY ("mentoringId") REFERENCES "Mentoring"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentoringCoupon" ADD CONSTRAINT "MentoringCoupon_usedByTransactionId_fkey" FOREIGN KEY ("usedByTransactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

