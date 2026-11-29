import { signup } from "../auth-actions";
import { Field, Notice, StateSelect, messages } from "@/components/ui";
import { RENEWAL_TERMS } from "@/lib/legal";

export const metadata = { title: "Sign up · White Oak Payroll" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error } = await messages(searchParams);
  return (
    <>
      <h1>Start running payroll</h1>
      <p className="muted">Create your login. Next, a short guide walks you through your EIN, state tax accounts, bank and team, in that order, and you can stop anytime.</p>
      <Notice error={error} />
      <form action={signup} className="form narrow">
        <Field label="Your name"><input name="name" required autoComplete="name" /></Field>
        <Field label="Work email"><input name="email" type="email" required autoComplete="email" /></Field>
        <Field label="Password" hint="At least 10 characters."><input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field>
        <Field label="Business legal name" hint="As registered with the IRS, for example Good PDX LLC."><input name="legalName" required autoComplete="organization" /></Field>
        <Field label="State where the business is located" hint="We run payroll in Connecticut, Massachusetts, Oregon and New York."><StateSelect name="state" /></Field>
        <p className="small muted">Somewhere else? <a href="/waitlist">Join the waitlist for your state</a>.</p>
        <label className="check">
          <input type="checkbox" name="attest" value="yes" required />
          <span>
            I am 18 or older, I am authorized to set up payroll for this business, and I agree to the{" "}
            <a href="/terms" target="_blank">Terms of Service</a> and <a href="/privacy" target="_blank">Privacy Policy</a>.
          </span>
        </label>
        <p className="small muted">{RENEWAL_TERMS}</p>
        <button type="submit">Create company</button>
        <p className="small muted">Already have an account? <a href="/login">Sign in</a></p>
      </form>
    </>
  );
}
