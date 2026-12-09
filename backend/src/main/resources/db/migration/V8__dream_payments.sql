ALTER TABLE "DreamContributions"
    ADD COLUMN "paymentStatus" VARCHAR(20) NOT NULL DEFAULT 'PLEDGED',
    ADD COLUMN "razorpayOrderId" VARCHAR(40),
    ADD COLUMN "razorpayPaymentId" VARCHAR(40);

CREATE UNIQUE INDEX "DreamContributions_razorpayOrderId_key"
    ON "DreamContributions"("razorpayOrderId")
    WHERE "razorpayOrderId" IS NOT NULL;
CREATE UNIQUE INDEX "DreamContributions_razorpayPaymentId_key"
    ON "DreamContributions"("razorpayPaymentId")
    WHERE "razorpayPaymentId" IS NOT NULL;
CREATE INDEX "DreamContributions_dreamId_paymentStatus_idx"
    ON "DreamContributions"("dreamId", "paymentStatus");

CREATE TABLE "DreamPayoutAccounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL UNIQUE,
    "referenceId" VARCHAR(64) NOT NULL UNIQUE,
    "razorpayAccountId" VARCHAR(64) UNIQUE,
    "status" VARCHAR(20) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DreamPayoutAccounts_ownerId_fkey"
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
);
