import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { databaseUrl } from "@/lib/db-url";
import { AREAS, LAUNCH_STATES, QUESTIONS, US_STATES, scoreAnswers, stateNotes, type Answer } from "@/lib/growth/scorecard";
import { monthlyBill } from "@/lib/pricing";
import { usd } from "@/components/ui";

export const metadata = { title: "Your payroll readiness score · White Oak Payroll", robots: { index: false } };
export const dynamic = "force-dynamic";

const ANSWER_LABEL: Record<Answer, string> = { yes: "Yes", no: "No", unsure: "Not sure" };

export default async function ScorecardResults({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!databaseUrl()) notFound();
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead || lead.kind !== "SCORECARD") notFound();
  // Re-score from the saved answers so a change to the quiz wording never shows a stale fix list.
  const answers = (lead.answers ?? {}) as Record<string, Answer>;
  const r = scoreAnswers(answers);
  const notes = stateNotes(lead.state, lead.employees);
  const served = (LAUNCH_STATES as readonly string[]).includes(lead.state);
  const text = new Map(QUESTIONS.map((q) => [q.id, q.text]));
  const price = lead.employees ? monthlyBill(lead.employees).total : null;

  return (
    <>
      <p className="muted small">Payroll Readiness Scorecard{lead.businessName ? ` for ${lead.businessName}` : ""}</p>
      <h1>{r.score} of 100</h1>
      <div className={`meter${r.band === "risk" ? " risk" : ""}`} aria-hidden="true"><span style={{ width: `${r.score}%` }} /></div>
      <p className="big" style={{ fontSize: "1.25rem" }}>{r.headline}</p>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Area</th><th className="num">Score</th></tr></thead>
          <tbody>{r.areas.map((a) => <tr key={a.key}><td>{a.label}</td><td className="num">{a.score}</td></tr>)}</tbody>
        </table>
      </div>

      {r.fixes.length > 0 ? (
        <>
          <h2>What to fix, most expensive first</h2>
          {r.fixes.map((f, i) => (
            <div key={f.id} className={`fix${f.answer === "no" ? " no" : ""}`}>
              <p className="small muted">{i + 1}. {AREAS[f.area]} · you answered {ANSWER_LABEL[f.answer]}</p>
              <p><b>{text.get(f.id)}</b></p>
              <p>{f.risk}</p>
              <p className="small"><b>With White Oak:</b> {f.whiteOak}</p>
            </div>
          ))}
        </>
      ) : (
        <p>You answered yes to everything. Keep it up, and keep this page for your records.</p>
      )}

      {notes.length > 0 && (
        <>
          <h2>{US_STATES[lead.state]} rules to know</h2>
          <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="small muted">General information, not legal or tax advice. Rules change; check with the state or your accountant.</p>
        </>
      )}

      <div className="card">
        {served ? (
          <>
            <p><b>White Oak handles every item on this list for {price !== null ? `${usd(price)} a month` : "one flat monthly price"}{lead.employees ? ` for your ${lead.employees} ${lead.employees === 1 ? "person" : "people"}` : ""}.</b></p>
            <p>No per-employee fee and no year-end fee. You see every employer tax before you approve a pay run.</p>
            <p><a href="/signup" className="button">Set up your company</a> · <a href="/preview">See a sample pay run</a></p>
          </>
        ) : (
          <>
            <p><b>White Oak does not run payroll in {US_STATES[lead.state] ?? "your state"} yet.</b></p>
            <p>Join the waitlist and we will email you once, when we open there. The states with the longest waitlist open first.</p>
            <p><a href="/waitlist" className="button">Join the {US_STATES[lead.state] ?? "state"} waitlist</a></p>
          </>
        )}
      </div>
      <p className="small"><a href="/scorecard">Take the scorecard again</a></p>
    </>
  );
}
