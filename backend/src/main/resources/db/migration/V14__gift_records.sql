CREATE TABLE "GiftRecords" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "giftName" VARCHAR(160) NOT NULL,
    "imageUrl" TEXT,
    "occasion" VARCHAR(120) NOT NULL,
    "giftDate" DATE NOT NULL,
    "message" VARCHAR(500),
    "status" VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    "receiptConfirmed" BOOLEAN NOT NULL DEFAULT FALSE,
    "receiptConfirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GiftRecords_senderId_fkey"
        FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE,
    CONSTRAINT "GiftRecords_recipientId_fkey"
        FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE,
    CONSTRAINT "GiftRecords_participants_check"
        CHECK ("senderId" <> "recipientId"),
    CONSTRAINT "GiftRecords_status_check"
        CHECK ("status" IN ('PLANNED', 'PURCHASED', 'SENT', 'DELIVERED')),
    CONSTRAINT "GiftRecords_receipt_check"
        CHECK (NOT "receiptConfirmed" OR "status" = 'DELIVERED')
);

CREATE INDEX "GiftRecords_recipientId_giftDate_idx"
    ON "GiftRecords"("recipientId", "giftDate" DESC, "createdAt" DESC);
CREATE INDEX "GiftRecords_senderId_giftDate_idx"
    ON "GiftRecords"("senderId", "giftDate" DESC, "createdAt" DESC);
