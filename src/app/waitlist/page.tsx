import { joinStateWaitlist } from "../growth-actions";
import { Field, Notice, messages } from "@/components/ui";
import { AllStatesSelect, Honeypot, NameEmail, NewsOptIn } from "@/components/lead-fields";
import { LAUNCH_STATES } from "@/lib/growth/scorecard";

export const metadata = {
  title: "State waitlist · White Oak Payroll",
  description: "White Oak runs payroll in Connecticut, Massachusetts, Oregon and New York. Join the waitlist for your state.",
};

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error, ok } = await messages(searchParams);
  return (
    <>
      <h1>Bring White Oak to your state</h1>
      <p>
        Today White Oak runs payroll in Connecticut, Massachusetts, Oregon and New York. Each new state means new tax
        tables, registrations and filings, so we open the states with the longest waitlist first.
      </p>
      <Notice error={error} ok={ok} />
      {!ok && (
        <form action={joinStateWaitlist} className="form narrow">
          <Honeypot />
          <NameEmail />
          <Field label="State where your people work"><AllStatesSelect exclude={LAUNCH_STATES} /></Field>
          <Field label="People you pay (optional)" hint="Helps us decide which state opens next."><input name="employees" type="number" min={0} max={100000} inputMode="numeric" /></Field>
          <Field label="Business name (optional)"><input name="businessName" autoComplete="organization" maxLength={160} /></Field>
          <NewsOptIn />
          <p className="small muted">We email you when your state opens. See our <a href="/privacy">Privacy Policy</a>.</p>
          <button type="submit">Join the waitlist</button>
        </form>
      )}
      <p className="small">In the meantime: <a href="/scorecard">check your payroll readiness score</a>.</p>
    </>
  );
}
