CREATE TABLE "Wishlists" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "visibility" VARCHAR(10) NOT NULL DEFAULT 'PRIVATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Wishlists_ownerId_fkey"
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "Wishlists_ownerId_createdAt_idx" ON "Wishlists"("ownerId", "createdAt");
CREATE INDEX "Wishlists_visibility_idx" ON "Wishlists"("visibility");

CREATE TABLE "WishlistItems" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wishlistId" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" VARCHAR(1000),
    "imageUrl" VARCHAR(2048),
    "productUrl" VARCHAR(2048),
    "estimatedPrice" NUMERIC(12, 2),
    "purchased" BOOLEAN NOT NULL DEFAULT FALSE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WishlistItems_wishlistId_fkey"
        FOREIGN KEY ("wishlistId") REFERENCES "Wishlists"("id") ON DELETE CASCADE
);
CREATE INDEX "WishlistItems_wishlistId_createdAt_idx" ON "WishlistItems"("wishlistId", "createdAt");
