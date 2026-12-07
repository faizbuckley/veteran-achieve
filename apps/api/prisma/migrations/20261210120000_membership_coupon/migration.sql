-- CreateTable
CREATE TABLE "MentoringCoupon" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "sourceTransactionId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MentoringCoupon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MentoringCoupon_sourceTransactionId_key" ON "MentoringCoupon"("sourceTransactionId");

-- CreateIndex
CREATE INDEX "MentoringCoupon_userId_expiresAt_idx" ON "MentoringCoupon"("userId", "expiresAt");

-- AddForeignKey
ALTER TABLE "MentoringCoupon" ADD CONSTRAINT "MentoringCoupon_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentoringCoupon" ADD CONSTRAINT "MentoringCoupon_sourceTransactionId_fkey" FOREIGN KEY ("sourceTransactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

