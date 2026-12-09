CREATE TABLE "Dreams" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(1000),
    "imageUrl" TEXT,
    "targetBudget" NUMERIC(12, 2) NOT NULL,
    "shareCode" VARCHAR(32) NOT NULL UNIQUE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Dreams_ownerId_fkey"
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "Dreams_ownerId_createdAt_idx" ON "Dreams"("ownerId", "createdAt");

CREATE TABLE "DreamContributions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dreamId" TEXT NOT NULL,
    "contributorName" VARCHAR(80) NOT NULL,
    "amount" NUMERIC(12, 2) NOT NULL,
    "message" VARCHAR(300),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DreamContributions_dreamId_fkey"
        FOREIGN KEY ("dreamId") REFERENCES "Dreams"("id") ON DELETE CASCADE
);
CREATE INDEX "DreamContributions_dreamId_createdAt_idx" ON "DreamContributions"("dreamId", "createdAt");
