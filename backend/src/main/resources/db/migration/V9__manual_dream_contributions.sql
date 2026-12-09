ALTER TABLE "User"
    ADD COLUMN "upiId" VARCHAR(255);

ALTER TABLE "DreamContributions"
    ADD COLUMN "contributionSource" VARCHAR(20) NOT NULL DEFAULT 'LEGACY',
    ADD COLUMN "transactionReference" VARCHAR(80);

UPDATE "DreamContributions"
SET "contributionSource" = CASE
    WHEN "paymentStatus" = 'SELF_SAVED' THEN 'PERSONAL_SAVING'
    ELSE 'LEGACY'
END;

UPDATE "DreamContributions"
SET "paymentStatus" = 'PENDING'
WHERE "paymentStatus" = 'PLEDGED';

CREATE UNIQUE INDEX "DreamContributions_transactionReference_ci_key"
    ON "DreamContributions"(LOWER("transactionReference"))
    WHERE "transactionReference" IS NOT NULL;
