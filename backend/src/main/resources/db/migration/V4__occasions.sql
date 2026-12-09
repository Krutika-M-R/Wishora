CREATE TABLE "Occasions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "occasionType" VARCHAR(30) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "occasionDate" DATE NOT NULL,
    "occasionTime" VARCHAR(10),
    "venue" VARCHAR(300),
    "onlineEvent" BOOLEAN NOT NULL DEFAULT FALSE,
    "personalMessage" VARCHAR(1000),
    "bannerUrl" VARCHAR(2048),
    "joinPermission" VARCHAR(30) NOT NULL,
    "approvalRequired" BOOLEAN NOT NULL DEFAULT FALSE,
    "visibility" VARCHAR(20) NOT NULL DEFAULT 'PUBLIC',
    "inviteCode" VARCHAR(32) NOT NULL UNIQUE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Occasions_ownerId_fkey"
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "Occasions_ownerId_createdAt_idx" ON "Occasions"("ownerId", "createdAt");
CREATE INDEX "Occasions_occasionDate_idx" ON "Occasions"("occasionDate");

CREATE TABLE "OccasionGiftCategories" (
    "occasionId" TEXT NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    PRIMARY KEY ("occasionId", "category"),
    CONSTRAINT "OccasionGiftCategories_occasionId_fkey"
        FOREIGN KEY ("occasionId") REFERENCES "Occasions"("id") ON DELETE CASCADE
);

CREATE TABLE "OccasionWishlists" (
    "occasionId" TEXT NOT NULL,
    "wishlistId" TEXT NOT NULL,
    PRIMARY KEY ("occasionId", "wishlistId"),
    CONSTRAINT "OccasionWishlists_occasionId_fkey"
        FOREIGN KEY ("occasionId") REFERENCES "Occasions"("id") ON DELETE CASCADE,
    CONSTRAINT "OccasionWishlists_wishlistId_fkey"
        FOREIGN KEY ("wishlistId") REFERENCES "Wishlists"("id") ON DELETE CASCADE
);
