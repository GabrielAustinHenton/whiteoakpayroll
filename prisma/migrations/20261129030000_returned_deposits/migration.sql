-- Returned direct deposits (ACH returns) and how each was rerouted.
-- Idempotent: preview deploys share the production database.
DO $$ BEGIN
    CREATE TYPE "DepositReturnStatus" AS ENUM ('WAITING', 'RESENT', 'CHECK_ISSUED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "ReturnedDeposit" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "payRunLineId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "returnCode" TEXT NOT NULL,
    "bouncedLast4" TEXT,
    "status" "DepositReturnStatus" NOT NULL DEFAULT 'WAITING',
    "resentToLast4" TEXT,
    "moneyRef" TEXT,
    "checkId" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "ReturnedDeposit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ReturnedDeposit_companyId_status_idx" ON "ReturnedDeposit"("companyId", "status");
CREATE INDEX IF NOT EXISTS "ReturnedDeposit_employeeId_status_idx" ON "ReturnedDeposit"("employeeId", "status");

DO $$ BEGIN
    ALTER TABLE "ReturnedDeposit" ADD CONSTRAINT "ReturnedDeposit_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE "ReturnedDeposit" ADD CONSTRAINT "ReturnedDeposit_payRunLineId_fkey" FOREIGN KEY ("payRunLineId") REFERENCES "PayRunLine"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
