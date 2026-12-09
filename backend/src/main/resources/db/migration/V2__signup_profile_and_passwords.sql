ALTER TABLE "EmailVerificationCode"
    ADD COLUMN IF NOT EXISTS "signupDisplayName" TEXT,
    ADD COLUMN IF NOT EXISTS "signupGender" TEXT,
    ADD COLUMN IF NOT EXISTS "signupAge" INTEGER,
    ADD COLUMN IF NOT EXISTS "signupPasswordHash" TEXT;

ALTER TABLE "UserProfile"
    ADD COLUMN IF NOT EXISTS "gender" TEXT,
    ADD COLUMN IF NOT EXISTS "age" INTEGER;
