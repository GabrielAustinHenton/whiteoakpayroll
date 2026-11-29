-- Contractor payments scheduled ahead of time. Idempotent: preview deploys share the production database.
CREATE TABLE IF NOT EXISTS "ScheduledContractorPayment" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contractorId" TEXT NOT NULL,
    "payScheduleId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "memo" TEXT,
    "repeat" TEXT NOT NULL,
    "startOn" TIMESTAMP(3) NOT NULL,
    "endOn" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduledContractorPayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ScheduledContractorPayment_payScheduleId_active_idx" ON "ScheduledContractorPayment"("payScheduleId", "active");

ALTER TABLE "ContractorPayment" ADD COLUMN IF NOT EXISTS "scheduledId" TEXT;

DO $$ BEGIN
    ALTER TABLE "ScheduledContractorPayment" ADD CONSTRAINT "ScheduledContractorPayment_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE "ContractorPayment" ADD CONSTRAINT "ContractorPayment_scheduledId_fkey" FOREIGN KEY ("scheduledId") REFERENCES "ScheduledContractorPayment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
