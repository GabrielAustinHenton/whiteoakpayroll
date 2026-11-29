import { db } from "../db";
import { runChecks, type RunFlag } from "./run-checks";
import { approveBy } from "./todos";

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Load the facts for a draft pay run and run the pre-approval checks: the pay run page shows them,
 * and approving refuses while any "stop" is left.
 */
export async function runFlags(payRunId: string, today = iso(new Date())): Promise<RunFlag[]> {
  const run = await db.payRun.findUniqueOrThrow({ where: { id: payRunId }, include: { lines: { include: { employee: true } }, _count: { select: { contractorPayments: true } } } });
  const onRun = run.lines.map((l) => l.employeeId);
  const [previous, waiting, overlapping, lastRegular] = await Promise.all([
    db.payRunLine.findMany({
      where: { employeeId: { in: onRun }, grossCents: { gt: 0 }, payRun: { status: "PAID", offCycle: false, payday: { lt: run.payday } } },
      orderBy: { payRun: { payday: "desc" } },
      select: { employeeId: true, grossCents: true },
    }),
    db.employee.findMany({ where: { companyId: run.companyId, payScheduleId: run.payScheduleId, status: { not: "TERMINATED" }, ssn: "" }, select: { firstName: true, lastName: true } }),
    db.payRun.findMany({
      where: { payScheduleId: run.payScheduleId, id: { not: run.id }, status: { not: "VOIDED" }, periodStart: { lte: run.periodEnd }, periodEnd: { gte: run.periodStart } },
      select: { payday: true, status: true, offCycle: true },
    }),
    db.payRun.findFirst({
      where: { payScheduleId: run.payScheduleId, id: { not: run.id }, status: "PAID", offCycle: false, payday: { lt: run.payday } },
      orderBy: { payday: "desc" },
      include: { lines: { where: { grossCents: { gt: 0 } }, include: { employee: true } } },
    }),
  ]);
  const last = new Map<string, number>();
  for (const p of previous) if (!last.has(p.employeeId)) last.set(p.employeeId, p.grossCents);
  const periodStart = iso(run.periodStart);
  // Paid last time, still employed through this period, still on this schedule, and not on this run.
  const leftOff = run.offCycle || !lastRegular
    ? []
    : lastRegular.lines
        .map((l) => l.employee)
        .filter((e) => !onRun.includes(e.id) && e.payScheduleId === run.payScheduleId && e.status !== "TERMINATED" && !(e.terminationDate && iso(e.terminationDate) < periodStart))
        .map((e) => `${e.firstName} ${e.lastName}`);
  const payday = iso(run.payday);
  return runChecks({
    today,
    payday,
    approveBy: approveBy(payday),
    periodStart,
    periodEnd: iso(run.periodEnd),
    offCycle: run.offCycle,
    overlapping: overlapping.map((o) => ({ payday: iso(o.payday), status: o.status as "DRAFT" | "APPROVED" | "PAID", offCycle: o.offCycle })),
    leftOff,
    previousRunGrossCents: run.offCycle ? null : (lastRegular?.grossCents ?? null),
    lines: run.lines.map((l) => ({
      name: `${l.employee.firstName} ${l.employee.lastName}`,
      payBasis: l.employee.payBasis,
      hours: l.hours,
      overtimeHours: l.overtimeHours,
      defaultHours: l.employee.defaultHours,
      bonusCents: l.bonusCents,
      grossCents: l.grossCents,
      netCents: l.netCents,
      previousGrossCents: last.get(l.employeeId) ?? null,
      paymentMethod: l.employee.paymentMethod,
      bankLast4: l.employee.bankLast4,
      i9Done: !!l.employee.i9CompletedAt,
      hireDate: iso(l.employee.hireDate),
      terminationDate: l.employee.terminationDate ? iso(l.employee.terminationDate) : null,
      payRateCents: l.employee.payRateCents,
    })),
    waitingOnboarding: waiting.map((w) => `${w.firstName} ${w.lastName}`),
    contractorPayments: run._count.contractorPayments,
  });
}
