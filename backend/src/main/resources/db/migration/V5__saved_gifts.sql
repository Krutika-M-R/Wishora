CREATE TABLE "SavedGifts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "store" VARCHAR(20) NOT NULL,
    "productUrl" VARCHAR(2048) NOT NULL,
    "estimatedPrice" NUMERIC(12, 2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SavedGifts_ownerId_fkey"
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "SavedGifts_ownerId_createdAt_idx" ON "SavedGifts"("ownerId", "createdAt");
