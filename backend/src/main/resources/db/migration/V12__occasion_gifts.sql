CREATE TABLE "OccasionGifts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "occasionId" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "source" VARCHAR(20) NOT NULL,
    "contributorName" VARCHAR(80),
    "message" VARCHAR(300),
    "claimedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OccasionGifts_occasionId_fkey"
        FOREIGN KEY ("occasionId") REFERENCES "Occasions"("id") ON DELETE CASCADE,
    CONSTRAINT "OccasionGifts_source_check"
        CHECK ("source" IN ('OWNER', 'GUEST')),
    CONSTRAINT "OccasionGifts_claim_check"
        CHECK (("claimedAt" IS NULL AND "contributorName" IS NULL)
            OR ("claimedAt" IS NOT NULL AND "contributorName" IS NOT NULL))
);

CREATE INDEX "OccasionGifts_occasionId_createdAt_idx"
    ON "OccasionGifts"("occasionId", "createdAt");
