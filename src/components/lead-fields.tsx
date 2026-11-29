import { Field } from "@/components/ui";
import { US_STATES } from "@/lib/growth/scorecard";

/** Hidden from people; bots fill it in and their submissions are dropped. */
export function Honeypot() {
  return (
    <label className="hp" aria-hidden="true">
      Leave this empty <input name="website" tabIndex={-1} autoComplete="off" />
    </label>
  );
}

export function AllStatesSelect({ name = "state", exclude = [] as readonly string[], required = true }) {
  return (
    <select name={name} defaultValue="" required={required}>
      <option value="" disabled={required}>Choose</option>
      {Object.entries(US_STATES)
        .filter(([code]) => !exclude.includes(code))
        .map(([code, label]) => <option key={code} value={code}>{label}</option>)}
    </select>
  );
}

export function NameEmail() {
  return (
    <>
      <Field label="Your name"><input name="name" required autoComplete="name" maxLength={120} /></Field>
      <Field label="Email"><input name="email" type="email" required autoComplete="email" maxLength={200} /></Field>
    </>
  );
}

/** Marketing email needs its own unticked box; the form's main purpose never implies consent. */
export function NewsOptIn({ label = "Also send me White Oak news (a few emails a year, unsubscribe anytime)." }) {
  return (
    <label className="check">
      <input type="checkbox" name="newsOptIn" value="yes" />
      <span className="small">{label}</span>
    </label>
  );
}
