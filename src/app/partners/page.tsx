import { applyAsPartner } from "../growth-actions";
import { Field, Notice, messages } from "@/components/ui";
import { AllStatesSelect, Honeypot, NameEmail, NewsOptIn } from "@/components/lead-fields";

export const metadata = {
  title: "For bookkeepers and accountants · White Oak Payroll",
  description: "Run payroll for all your clients from one White Oak bureau for $200 a month flat.",
};

export default async function PartnersPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error, ok } = await messages(searchParams);
  return (
    <>
      <h1>For bookkeepers and accountants</h1>
      <p>
        Run payroll for every client from one White Oak bureau for <b>$200 a month, flat</b>. No per-client or
        per-employee charge, however many clients you add.
      </p>
      <ul>
        <li>Your staff enter hours and run payroll; your clients only see their reports and add employees.</li>
        <li>Your staff see only your clients, never anyone else&apos;s.</li>
        <li>941, 940, state returns, W-2s, 1099s and the 1096 are filled in from the pay runs and archived for audits.</li>
        <li>Paychecks by direct deposit or printed checks.</li>
      </ul>
      <Notice error={error} ok={ok} />
      {!ok && (
        <form action={applyAsPartner} className="form narrow">
          <Honeypot />
          <NameEmail />
          <Field label="Firm name"><input name="businessName" required autoComplete="organization" maxLength={160} /></Field>
          <Field label="State where you are based (optional)"><AllStatesSelect required={false} /></Field>
          <Field label="Payroll clients today (optional)"><input name="clientCount" type="number" min={0} max={100000} inputMode="numeric" /></Field>
          <Field label="Anything we should know? (optional)"><textarea name="note" rows={3} maxLength={1000} /></Field>
          <NewsOptIn label="Also send me White Oak partner news (a few emails a year, unsubscribe anytime)." />
          <button type="submit">Ask about a bureau</button>
        </form>
      )}
    </>
  );
}
