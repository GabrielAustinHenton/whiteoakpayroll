import { SUPPORT_EMAIL, TERMS_VERSION } from "@/lib/legal";

export const metadata = { title: "Privacy Policy · White Oak Payroll" };

export default function PrivacyPage() {
  return (
    <article className="legal">
      <h1>Privacy Policy</h1>
      <p className="muted small">Last updated {TERMS_VERSION}.</p>
      <p>
        White Oak Payroll runs payroll for businesses. This page explains what we collect, why, and who we share it with. Questions or
        requests: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> name, email, password (stored only as a secure hash) and, if you turn it on, two-step sign-in.</li>
        <li><b>Company details:</b> legal name, EIN, address, tax account numbers and bank details for payroll.</li>
        <li><b>Employee and contractor details your employer enters or you enter during onboarding:</b> name, address, Social Security number, date of birth, tax withholding choices (W-4 and state forms), I-9 information, bank accounts for direct deposit, pay, hours and deductions.</li>
        <li><b>Time clock (only if your employer turns on Time Tracking):</b> your location at the moment you punch in or out, to check you are at a work site, and an optional photo taken at the punch.</li>
        <li><b>Scorecard, waitlist and partner forms:</b> the name, email, business name, state and number of people you pay that you type in, plus your scorecard answers and notes. We use them to show and email your results, to tell you when White Oak opens in your state, or to answer your partner request. We send news emails only if you tick that box, and every one has an unsubscribe link.</li>
        <li><b>Security logs:</b> sign-ins and changes, with time and IP address, so we can spot misuse.</li>
      </ul>

      <h2>What we don&rsquo;t do</h2>
      <ul>
        <li>No advertising, and we never sell or rent personal information.</li>
        <li>No third-party analytics, tracking pixels or session recording. We don&rsquo;t record what you type or click.</li>
        <li>No fonts or scripts loaded from other companies&rsquo; servers. We only use cookies needed to run the service: keeping you signed in, and remembering a time clock kiosk device.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>
        To calculate and pay wages, withhold and pay taxes, file tax returns and forms (such as 941, W-2 and 1099), send you pay stubs
        and account emails, keep accounts secure, and meet record-keeping laws.
      </p>

      <h2>Who we share it with</h2>
      <ul>
        <li><b>Government agencies</b> (IRS, Social Security Administration, state tax and labor departments) as tax and labor law requires.</li>
        <li><b>Our bank</b>, to move direct deposits and tax payments.</li>
        <li><b>Service providers</b> that run the service for us: Vercel (hosting), Neon (database) and Resend (email). They may use the data only to provide their service to us.</li>
        <li><b>OpenStreetMap</b>, only when an employer searches for a work address on the time clock map: the map tiles and address search come from OpenStreetMap&rsquo;s servers, which see the employer&rsquo;s IP address.</li>
        <li><b>Retirement plan providers</b> your employer connects, for your contributions.</li>
        <li>Others only if the law requires it or you ask us to.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Payroll and tax records are kept for at least as long as federal and state law require (generally 4 years for employment
        tax records, longer for some state rules), then deleted.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can see and update much of your information in the app. Employees should ask their employer first, since the employer
        controls their payroll records. You can also email us to ask for a copy, a correction or deletion; we will answer within 30
        days, keeping only what tax and employment law require us to keep. Depending on where you live (for example California), you
        may have further rights, and we will not treat you differently for using them.
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit, access is limited by role, staff must use two-step sign-in, and every change is logged. If a
        breach affects your information, we will tell you and your employer as the law requires.
      </p>

      <h2>Children</h2>
      <p>White Oak is for businesses and their workers. We do not knowingly collect information from children under 13.</p>
    </article>
  );
}
