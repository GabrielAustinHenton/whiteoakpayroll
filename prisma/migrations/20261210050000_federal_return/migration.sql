-- Annual Form 944 filers. Idempotent: preview deploys share the production database.
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "federalReturn" TEXT NOT NULL DEFAULT '941';
