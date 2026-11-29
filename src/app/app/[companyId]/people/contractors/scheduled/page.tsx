import { db } from "@/lib/db";
import { canUse, requireArea } from "@/lib/auth/session";
import { Field, Notice, dateStr, messages, prettyDate, usd } from "@/components/ui";
import { nextPeriod, type Frequency } from "@/lib/app/periods";
import { REPEAT_LABELS, scheduleStatus, type Repeat } from "@/lib/app/scheduled-contractor-payments";
import { scheduleContractorPayment, stopScheduledContractorPayment } from "../../../actions";

export default async function ScheduledContractorPayments({ params, searchParams }: { params: Promise<{ companyId: string }>; searchParams: Promise<Record<string, string>> }) {
  const { companyId } = await params;
  const { role, mode } = await requireArea(companyId, "reports");
  const staff = canUse(role, "payroll", mode);
  const { error, ok } = await messages(searchParams);
  const [contractors, schedules, scheduled] = await Promise.all([
    db.contractor.findMany({ where: { companyId, status: "ACTIVE" }, orderBy: { legalName: "asc" } }),
    db.paySchedule.findMany({
      where: { companyId },
      include: { payRuns: { where: { offCycle: false, status: { not: "VOIDED" } }, orderBy: { payday: "desc" }, take: 1 } },
      orderBy: { name: "asc" },
    }),
    db.scheduledContractorPayment.findMany({
      where: { companyId },
      include: { contractor: true, payments: { where: { payRun: { status: { not: "VOIDED" } } }, include: { payRun: true }, orderBy: { paidOn: "desc" } } },
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    }),
  ]);
  const today = dateStr(new Date());
  // The next regular payday that has no pay run yet, per schedule: the natural first payday.
  const nextPayday = new Map(
    schedules.map((s) => [s.id, nextPeriod(s.frequency as Frequency, dateStr(s.anchorPayday), s.payLagDays, s.payRuns[0] ? dateStr(s.payRuns[0].payday) : null).payday]),
  );
  const scheduleName = new Map(schedules.map((s) => [s.id, s.name]));
  const name = (k: { legalName: string; businessName: string | null }) => k.businessName ?? k.legalName;

  return (
    <>
      <p className="small"><a href={`/app/${companyId}/people`}>← People</a></p>
      <h1>Scheduled contractor payments</h1>
      <p className="muted">
        Set up a contractor payment once and it is added to your pay runs for you: one time, every payday, or on the first payday of each month.
        Nothing is paid until you approve the pay run, and you can remove it from any draft.
      </p>
      <Notice error={error} ok={ok} />

      {scheduled.length === 0 ? <p className="muted">Nothing scheduled yet.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Contractor</th><th className="num">Amount</th><th>How often</th><th>Pay runs</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {scheduled.map((s) => {
                const paid = s.payments.filter((p) => p.payRun?.status === "PAID").map((p) => dateStr(p.paidOn));
                const status = scheduleStatus({ repeat: s.repeat as Repeat, endOn: s.endOn ? dateStr(s.endOn) : null, active: s.active }, paid, today);
                const range = s.repeat === "ONCE" ? `on or after ${prettyDate(s.startOn)}` : `from ${prettyDate(s.startOn)}${s.endOn ? ` to ${prettyDate(s.endOn)}` : ""}`;
                return (
                  <tr key={s.id}>
                    <td>{name(s.contractor)}{s.memo ? <span className="small muted"> · {s.memo}</span> : null}</td>
                    <td className="num">{usd(s.amountCents)}</td>
                    <td>{REPEAT_LABELS[s.repeat as Repeat] ?? s.repeat} <span className="small muted">{range} · {scheduleName.get(s.payScheduleId) ?? "pay schedule removed"}</span></td>
                    <td className="small">{paid.length ? `Paid ${paid.length} time${paid.length === 1 ? "" : "s"}, last ${paid[0]}` : s.payments.length ? "On a draft pay run" : "Not added yet"}</td>
                    <td><span className={`badge ${status === "active" ? "active" : "terminated"}`}>{status}</span></td>
                    <td>
                      {staff && s.active && status === "active" && (
                        <form action={stopScheduledContractorPayment} className="inline">
                          <input type="hidden" name="companyId" value={companyId} />
                          <input type="hidden" name="scheduledId" value={s.id} />
                          <button type="submit" className="link">Stop</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {staff && (
        <>
          <h2>Schedule a payment</h2>
          {contractors.length === 0 ? (
            <p className="muted">Add a contractor first. <a href={`/app/${companyId}/people/contractors/new`}>Add contractor</a></p>
          ) : schedules.length === 0 ? (
            <p className="muted">Add a pay schedule in Company settings first.</p>
          ) : (
            <form action={scheduleContractorPayment} className="form">
              <input type="hidden" name="companyId" value={companyId} />
              <div className="row">
                <Field label="Contractor">
                  <select name="contractorId" required defaultValue={contractors.length === 1 ? contractors[0].id : ""}>
                    {contractors.length > 1 && <option value="" disabled>Pick one</option>}
                    {contractors.map((k) => <option key={k.id} value={k.id}>{name(k)}</option>)}
                  </select>
                </Field>
                <Field label="Amount"><input name="amount" inputMode="decimal" placeholder="500.00" required /></Field>
                <Field label="Memo (optional)" hint="Shows on the pay run, e.g. monthly retainer"><input name="memo" /></Field>
              </div>
              <div className="row">
                <Field label="How often">
                  <select name="repeat" defaultValue="MONTHLY">
                    {(Object.keys(REPEAT_LABELS) as Repeat[]).map((r) => <option key={r} value={r}>{REPEAT_LABELS[r]}</option>)}
                  </select>
                </Field>
                {schedules.length > 1 ? (
                  <Field label="Pay schedule">
                    <select name="payScheduleId" defaultValue={schedules[0].id}>
                      {schedules.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </Field>
                ) : <input type="hidden" name="payScheduleId" value={schedules[0].id} />}
                <Field label="First payday" hint={`Your next payday is ${nextPayday.get(schedules[0].id)}`}><input type="date" name="startOn" required defaultValue={nextPayday.get(schedules[0].id)} /></Field>
                <Field label="Last payday (optional)" hint="Leave blank to keep paying until you stop it"><input type="date" name="endOn" /></Field>
              </div>
              <button type="submit">Schedule payment</button>
            </form>
          )}
        </>
      )}
    </>
  );
}
