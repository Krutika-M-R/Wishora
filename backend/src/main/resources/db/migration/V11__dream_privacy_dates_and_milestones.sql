ALTER TABLE "Dreams"
    ADD COLUMN "targetDate" DATE,
    ADD COLUMN "publiclyVisible" BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN "showContributorNames" BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN "showContributionAmounts" BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN "allowAnonymousContributions" BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN "showSupporterMessages" BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE "DreamContributions"
    ADD COLUMN "anonymous" BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE "DreamMilestones" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dreamId" TEXT NOT NULL,
    "percentage" SMALLINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "celebratedAt" TIMESTAMP(3),
    CONSTRAINT "DreamMilestones_dreamId_fkey"
        FOREIGN KEY ("dreamId") REFERENCES "Dreams"("id") ON DELETE CASCADE,
    CONSTRAINT "DreamMilestones_dreamId_percentage_key" UNIQUE ("dreamId", "percentage"),
    CONSTRAINT "DreamMilestones_percentage_check" CHECK ("percentage" IN (25, 50, 75, 100))
);

INSERT INTO "DreamMilestones" ("id", "dreamId", "percentage", "celebratedAt")
SELECT gen_random_uuid()::TEXT, dream_totals."dreamId", milestone.percentage, CURRENT_TIMESTAMP
FROM (
    SELECT dream."id" AS "dreamId",
           dream."targetBudget",
           COALESCE(SUM(contribution."amount"), 0) AS "collected"
    FROM "Dreams" dream
    LEFT JOIN "DreamContributions" contribution
        ON contribution."dreamId" = dream."id"
        AND contribution."paymentStatus" IN ('PAID', 'CONFIRMED', 'SELF_SAVED')
    GROUP BY dream."id", dream."targetBudget"
) dream_totals
CROSS JOIN (VALUES (25), (50), (75), (100)) AS milestone(percentage)
WHERE dream_totals."collected" >= dream_totals."targetBudget" * milestone.percentage / 100;
