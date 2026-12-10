import { submitScorecard } from "../growth-actions";
import { Field, Notice, messages } from "@/components/ui";
import { AllStatesSelect, Honeypot, NameEmail, NewsOptIn } from "@/components/lead-fields";
import { AREAS, CURRENT_METHODS, QUESTIONS, type AreaKey } from "@/lib/growth/scorecard";

export const metadata = {
  title: "Payroll Readiness Scorecard · White Oak Payroll",
  description: "12 yes-or-no questions, 2 minutes: find out which payroll penalties your small business is exposed to and what to fix first.",
};

export default async function ScorecardPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error } = await messages(searchParams);
  return (
    <>
      <h1>Payroll Readiness Scorecard</h1>
      <p>
        Twelve yes-or-no questions, about two minutes. You get a score out of 100, the payroll penalties you are most
        exposed to, and the rules for your state. Free, whether or not you ever use White Oak.
      </p>
      <Notice error={error} />
      <form action={submitScorecard} className="form">
        <Honeypot />
        {(Object.keys(AREAS) as AreaKey[]).map((area, ai) => (
          <fieldset key={area}>
            <legend>{ai + 1}. {AREAS[area]}</legend>
            {QUESTIONS.filter((q) => q.area === area).map((q) => (
              <div className="quiz-q" key={q.id} role="radiogroup" aria-labelledby={`q-${q.id}`}>
                <p id={`q-${q.id}`}>{q.text}</p>
                <div className="quiz-a">
                  <label><input type="radio" name={`q_${q.id}`} value="yes" required /> Yes</label>
                  <label><input type="radio" name={`q_${q.id}`} value="no" /> No</label>
                  <label><input type="radio" name={`q_${q.id}`} value="unsure" /> Not sure</label>
                </div>
              </div>
            ))}
          </fieldset>
        ))}
        <fieldset>
          <legend>5. About your business</legend>
          <Field label="State where your people work"><AllStatesSelect /></Field>
          <Field label="People you pay (employees and contractors)"><input name="employees" type="number" min={0} max={100000} inputMode="numeric" /></Field>
          <Field label="How do you run payroll today?">
            <select name="currentMethod" defaultValue="">
              <option value="">Choose</option>
              {Object.entries(CURRENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="What is the most annoying part of payroll for you? (optional)"><textarea name="note" rows={2} maxLength={1000} /></Field>
        </fieldset>
        <fieldset>
          <legend>Where should we send your results?</legend>
          <NameEmail />
          <Field label="Business name (optional)"><input name="businessName" autoComplete="organization" maxLength={160} /></Field>
          <NewsOptIn />
          <p className="small muted">We email you your results link once. See our <a href="/privacy">Privacy Policy</a>.</p>
        </fieldset>
        <button type="submit">See my score</button>
      </form>
    </>
  );
}
