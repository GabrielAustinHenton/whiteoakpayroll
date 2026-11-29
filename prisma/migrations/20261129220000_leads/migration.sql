-- Marketing-site leads: scorecard takers, state waitlist, bureau partners.
-- Idempotent: preview deploys share the production database.
DO $$ BEGIN
    CREATE TYPE "LeadKind" AS ENUM ('SCORECARD', 'STATE_WAITLIST', 'BUREAU_PARTNER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "Lead" (
    "id" TEXT NOT NULL,
    "kind" "LeadKind" NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "businessName" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "employees" INTEGER,
    "clientCount" INTEGER,
    "currentMethod" TEXT,
    "note" TEXT NOT NULL DEFAULT '',
    "score" INTEGER,
    "answers" JSONB,
    "newsOptIn" BOOLEAN NOT NULL DEFAULT false,
    "unsubscribeToken" TEXT NOT NULL,
    "unsubscribedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Lead_unsubscribeToken_key" ON "Lead"("unsubscribeToken");
CREATE UNIQUE INDEX IF NOT EXISTS "Lead_kind_email_key" ON "Lead"("kind", "email");
CREATE INDEX IF NOT EXISTS "Lead_kind_createdAt_idx" ON "Lead"("kind", "createdAt");
