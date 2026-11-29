import type { ReturnedDeposit } from "@prisma/client";
import { db } from "../db";
import { appUrl, buttonEmail, sendEmail } from "../email";
import { featuresFor } from "./features";
import { audit, issueCheck } from "./payroll-service";

/**
 * Returned direct deposits. When an employee's bank sends a paycheck back (closed or wrong
 * account), the pay goes out again without anyone chasing it: we ask the employee for a new
 * account, and the moment they save one the deposit is resent there. If they pick paper checks
 * instead, or the owner decides not to wait, a check is issued and the returned money goes back to
 * the company's account. Money movement is simulated until TD Bank is connected, including the
 * return file, so for now returns are recorded by hand from the pay run.
 */

/** The NACHA return codes a paycheck credit usually comes back with. */
export const RETURN_CODES: Record<string, string> = {
  R02: "Account closed",
  R03: "No account, or the name doesn't match",
  R04: "Invalid account number",
  R16: "Account frozen",
  R20: "Not a checking or savings account",
  R23: "The employee's bank refused the deposit",
  R17: "Account details don't look right",
};

export const returnReason = (code: string) => RETURN_CODES[code] ?? "Returned by the bank";

export type RerouteStep =
  | { kind: "resend"; toLast4: string }
  | { kind: "check" }
  | { kind: "wait" };

/**
 * What to do with a returned deposit given the employee's payment details now. A deposit is never
 * sent again to the account it bounced from: that account was closed or wrong.
 */
export function rerouteStep(r: { bouncedLast4: string | null }, e: { paymentMethod: string; bankLast4: string | null }): RerouteStep {
  if (e.paymentMethod === "CHECK") return { kind: "check" };
  if (e.bankLast4 && e.bankLast4 !== r.bouncedLast4) return { kind: "resend", toLast4: e.bankLast4 };
  return { kind: "wait" };
}

const ref = (prefix: string, id: string) => `SIMULATED-${prefix}-${id.slice(-8).toUpperCase()}`;

/**
 * Record that a paycheck's direct deposit came back. If the employee's details already allow it
 * (paper checks, or a newer account than the one it bounced from) it is rerouted right away;
 * otherwise the employee is asked for a new account.
 */
export async function recordReturnedDeposit(companyId: string, payRunLineId: string, returnCode: string, actorId: string) {
  if (!RETURN_CODES[returnCode]) throw new Error("Pick the reason the bank gave.");
  const line = await db.payRunLine.findFirst({
    where: { id: payRunLineId, payRun: { companyId } },
    include: { payRun: true, employee: true, checks: true, returnedDeposits: { orderBy: { createdAt: "desc" } } },
  });
  if (!line) throw new Error("That paycheck isn't in this company.");
  if (line.payRun.status !== "PAID") throw new Error("Only paid paychecks can come back from the bank.");
  if (line.netCents <= 0) throw new Error("This paycheck had no net pay to deposit.");
  if (line.checks.some((c) => c.status === "ISSUED")) throw new Error("This paycheck was paid by paper check, not direct deposit.");
  const last = line.returnedDeposits[0];
  if (last?.status === "WAITING") throw new Error("This deposit is already marked as returned.");
  // A resend that bounces too came back from the account it was resent to.
  const bouncedLast4 = last?.status === "RESENT" ? last.resentToLast4 : line.employee.bankLast4;
  const r = await db.returnedDeposit.create({
    data: { companyId, payRunLineId, employeeId: line.employeeId, amountCents: line.netCents, returnCode, bouncedLast4, recordedById: actorId },
  });
  await audit(actorId, companyId, "deposit.returned", { payRunLineId, returnCode, amountCents: line.netCents });
  const done = await applyStep(r, actorId);
  if (!done) await askEmployeeForAccount(r.id);
  return { returned: r, rerouted: done };
}

/** Reroute one waiting return if the employee's details allow it. Returns what happened, or null. */
async function applyStep(r: ReturnedDeposit, actorId: string | null): Promise<RerouteStep | null> {
  const e = await db.employee.findUniqueOrThrow({ where: { id: r.employeeId } });
  const step = rerouteStep(r, e);
  if (step.kind === "wait") return null;
  if (step.kind === "resend") {
    const n = await db.returnedDeposit.updateMany({
      where: { id: r.id, status: "WAITING" },
      data: { status: "RESENT", resentToLast4: step.toLast4, moneyRef: ref("RESEND", r.id), resolvedAt: new Date() },
    });
    if (!n.count) return null;
    await audit(actorId, r.companyId, "deposit.resent", { returnedDepositId: r.id, toLast4: step.toLast4, amountCents: r.amountCents });
    return step;
  }
  await payByCheck(r, actorId);
  return step;
}

async function payByCheck(r: ReturnedDeposit, actorId: string | null) {
  const line = await db.payRunLine.findUniqueOrThrow({ where: { id: r.payRunLineId }, include: { employee: true } });
  const check = await db.$transaction(async (tx) => {
    const claimed = await tx.returnedDeposit.updateMany({ where: { id: r.id, status: "WAITING" }, data: { status: "CHECK_ISSUED", resolvedAt: new Date() } });
    if (!claimed.count) return null;
    // Dated today: the employee is being paid now, not on the original payday.
    const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
    const c = await issueCheck(tx, r.companyId, today, { payRunLineId: r.payRunLineId, payee: `${line.employee.firstName} ${line.employee.lastName}`, amountCents: r.amountCents });
    // The check is drawn on the company's account, so the bounced money goes back there.
    await tx.returnedDeposit.update({ where: { id: r.id }, data: { checkId: c.id, moneyRef: ref("REFUND", r.id) } });
    return c;
  });
  if (check) await audit(actorId, r.companyId, "deposit.paid_by_check", { returnedDepositId: r.id, checkNumber: check.number, amountCents: r.amountCents });
  return check;
}

/** Called after an employee's bank account or payment method changes: reroute anything waiting. */
export async function rerouteForEmployee(employeeId: string, actorId: string | null) {
  const waiting = await db.returnedDeposit.findMany({ where: { employeeId, status: "WAITING" }, orderBy: { createdAt: "asc" } });
  const steps: RerouteStep[] = [];
  for (const r of waiting) {
    const s = await applyStep(r, actorId);
    if (s) steps.push(s);
  }
  return steps;
}

/** The owner or payroll staff decide not to wait for a new account. */
export async function payReturnedByCheck(companyId: string, returnedDepositId: string, actorId: string) {
  const r = await db.returnedDeposit.findFirst({ where: { id: returnedDepositId, companyId } });
  if (!r) throw new Error("That returned deposit isn't in this company.");
  if (r.status !== "WAITING") throw new Error("This deposit was already rerouted.");
  const c = await payByCheck(r, actorId);
  if (!c) throw new Error("This deposit was already rerouted.");
  return c;
}

/** Email the employee (when they use the portal) and the owners. Payroll staff see it on the pay run. */
async function askEmployeeForAccount(returnedDepositId: string) {
  const r = await db.returnedDeposit.findUniqueOrThrow({
    where: { id: returnedDepositId },
    include: { company: { include: { memberships: { where: { role: { in: ["CLIENT_OWNER", "CLIENT_HR"] } }, include: { user: true } } } }, payRunLine: { include: { employee: true, payRun: true } } },
  });
  const e = r.payRunLine.employee;
  const company = r.company.tradeName || r.company.legalName;
  const amount = (r.amountCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const payday = r.payRunLine.payRun.payday.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
  const why = returnReason(r.returnCode).toLowerCase();
  if (featuresFor(r.company).employeePortal && e.userId && e.email) {
    await sendEmail(
      buttonEmail({
        to: e.email,
        subject: `Your ${payday} paycheck came back from your bank`,
        lines: [
          `Your bank sent back the ${amount} direct deposit from ${company} (${why}${r.bouncedLast4 ? `, account ending ${r.bouncedLast4}` : ""}).`,
          "Enter your current bank account and we'll send it again right away. You can also choose a paper check.",
        ],
        button: "Update my bank account",
        url: `${appUrl()}/me/details`,
      }),
    );
  }
  for (const m of r.company.memberships) {
    await sendEmail(
      buttonEmail({
        to: m.user.email,
        subject: `${e.firstName} ${e.lastName}'s ${payday} deposit was returned`,
        lines: [
          `The bank sent back ${e.firstName}'s ${amount} paycheck (${why}).`,
          featuresFor(r.company).employeePortal && e.userId
            ? `We asked ${e.firstName} for a new account and will resend it as soon as they save one. You can also pay it by paper check now.`
            : `Update ${e.firstName}'s bank account on their page and it is resent automatically, or pay it by paper check now.`,
        ],
        button: "See the pay run",
        url: `${appUrl()}/app/${r.companyId}/payroll/${r.payRunLine.payRunId}`,
      }),
    );
  }
}
