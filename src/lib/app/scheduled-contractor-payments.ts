import { db } from "../db";

/**
 * Contractor payments set up ahead of time (Gusto's "automated contractor payments"). A schedule
 * is added to regular pay runs on its pay schedule when each run is started, so the owner only
 * reviews and approves. Pure rules first, then the database step.
 */

export type Repeat = "ONCE" | "EVERY_PAYDAY" | "MONTHLY";
export const REPEAT_LABELS: Record<Repeat, string> = {
  ONCE: "Once",
  EVERY_PAYDAY: "Every payday",
  MONTHLY: "First payday of each month",
};

export interface ScheduleRule {
  repeat: Repeat;
  /** YYYY-MM-DD */
  startOn: string;
  endOn: string | null;
  active: boolean;
  contractorActive: boolean;
  /** Paydays (YYYY-MM-DD) of runs, not voided, that already carry a payment from this schedule. */
  alreadyOn: string[];
}

/** Does a regular pay run with this payday get a payment from the schedule? */
export function dueOn(r: ScheduleRule, payday: string): boolean {
  if (!r.active || !r.contractorActive) return false;
  if (payday < r.startOn) return false;
  if (r.endOn && payday > r.endOn && r.repeat !== "ONCE") return false;
  if (r.alreadyOn.includes(payday)) return false;
  if (r.repeat === "ONCE") return r.alreadyOn.length === 0;
  if (r.repeat === "MONTHLY") return !r.alreadyOn.some((d) => d.slice(0, 7) === payday.slice(0, 7));
  return true;
}

/** A one-time payment is finished once it is on a paid run; a repeating one once its end has passed. */
export function scheduleStatus(r: { repeat: Repeat; endOn: string | null; active: boolean }, paidOn: string[], today: string): "active" | "done" | "stopped" {
  if (!r.active) return paidOn.length && r.repeat === "ONCE" ? "done" : "stopped";
  if (r.repeat === "ONCE" && paidOn.length) return "done";
  if (r.endOn && r.endOn < today && r.repeat !== "ONCE") return "done";
  return "active";
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Add every scheduled contractor payment that is due on this (regular, draft) pay run. */
export async function addScheduledPayments(payRunId: string): Promise<number> {
  const run = await db.payRun.findUniqueOrThrow({ where: { id: payRunId } });
  if (run.offCycle || run.status !== "DRAFT") return 0;
  const payday = iso(run.payday);
  const schedules = await db.scheduledContractorPayment.findMany({
    where: { payScheduleId: run.payScheduleId, companyId: run.companyId, active: true },
    include: {
      contractor: { select: { status: true } },
      payments: { where: { payRun: { status: { not: "VOIDED" } } }, select: { payRun: { select: { payday: true } } } },
    },
  });
  let added = 0;
  for (const s of schedules) {
    const rule: ScheduleRule = {
      repeat: s.repeat as Repeat,
      startOn: iso(s.startOn),
      endOn: s.endOn ? iso(s.endOn) : null,
      active: s.active,
      contractorActive: s.contractor.status === "ACTIVE",
      alreadyOn: s.payments.flatMap((p) => (p.payRun ? [iso(p.payRun.payday)] : [])),
    };
    if (!dueOn(rule, payday)) continue;
    await db.contractorPayment.create({
      data: { contractorId: s.contractorId, payRunId, amountCents: s.amountCents, memo: s.memo, paidOn: run.payday, scheduledId: s.id },
    });
    added++;
  }
  return added;
}
