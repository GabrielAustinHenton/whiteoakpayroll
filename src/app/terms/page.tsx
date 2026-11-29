import { RENEWAL_TERMS, SUPPORT_EMAIL, TERMS_VERSION } from "@/lib/legal";

export const metadata = { title: "Terms of Service · White Oak Payroll" };

export default function TermsPage() {
  return (
    <article className="legal">
      <h1>Terms of Service</h1>
      <p className="muted small">Last updated {TERMS_VERSION}.</p>
      <p>
        These terms cover your use of White Oak Payroll (&ldquo;White Oak&rdquo;, &ldquo;we&rdquo;), the payroll service at
        whiteoakpayroll.com. By creating an account or setting your password from an invite, you agree to them. Questions:{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>Who can use White Oak</h2>
      <p>
        White Oak is a service for businesses. The person who signs up a company must be 18 or older and authorized to act for that
        business. Employees and contractors get access only when their employer invites them. White Oak is not meant for children,
        and we do not knowingly collect information from anyone under 13.
      </p>

      <h2>Your responsibilities as the employer</h2>
      <ul>
        <li>Give us accurate company, employee, pay and tax information, and keep it up to date.</li>
        <li>Review each pay run before you approve it. You are the employer of record and remain responsible for your payroll taxes and filings.</li>
        <li>Have the funds for wages, taxes and fees in your bank account on the day a pay run is debited.</li>
        <li>Keep your login safe and only invite people who should see your company&rsquo;s payroll.</li>
      </ul>

      <h2>What we do</h2>
      <p>
        We calculate pay and withholding, prepare pay stubs and tax forms, and, where you turn them on, file returns and move money
        for you. We work to get every number right, and if we find a mistake in our calculations we will tell you and help you correct
        it. We are not responsible for errors caused by information you gave us, late funding, or changes you make after a pay run
        is approved.
      </p>

      <h2 id="billing">Price, renewal and cancelling</h2>
      <p>{RENEWAL_TERMS}</p>
      <ul>
        <li>The price for a month is set by the number of people on your payroll that month. Employees count from the day you add them; contractors count only in months you pay them.</li>
        <li>Paid add-ons (such as Time Tracking) renew monthly with your plan. You can turn one off any time and it stops at the end of that month.</li>
        <li>We do not refund partial months. If we change our prices, we will email you at least 30 days before the change applies.</li>
        <li>Before your plan ends, download the pay stubs, tax forms and reports you need. We keep payroll records for as long as tax law requires.</li>
      </ul>

      <h2>Your data</h2>
      <p>
        Your company&rsquo;s data belongs to you. We use it only to run your payroll and as described in our{" "}
        <a href="/privacy">Privacy Policy</a>. We never sell it.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Don&rsquo;t use White Oak to break the law, pay people you are not allowed to pay, upload anything you don&rsquo;t have the right
        to share, or try to get into another company&rsquo;s data. We may suspend an account that does.
      </p>

      <h2 id="copyright">Copyright complaints</h2>
      <p>
        If you believe something uploaded to White Oak infringes your copyright, email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with: your contact details, the work you own, where the material is
        on White Oak, a statement that you believe in good faith the use is not authorized, and a statement, under penalty of
        perjury, that your notice is accurate and that you are the owner or authorized to act for the owner, with your signature.
        We will remove infringing material and may close the accounts of repeat infringers.
      </p>

      <h2>Limits</h2>
      <p>
        White Oak is provided as is, and our total liability for any claim is limited to the fees
        you paid us in the 12 months before the claim. We are not liable for indirect or consequential losses.
      </p>

      <h2>Changes</h2>
      <p>
        If we change these terms in a way that matters, we will email account owners and show the new terms the next time you sign
        in. Continuing to use White Oak after that means you accept them.
      </p>
    </article>
  );
}
