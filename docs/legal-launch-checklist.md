# Legal launch checklist

Plain-language notes on six common legal traps for web apps and where White Oak Payroll stands on each.
This is not legal advice. Have a lawyer review the Terms of Service and Privacy Policy before charging real customers.

| # | Risk | What it means for White Oak | Status |
|---|------|-----------------------------|--------|
| 1 | COPPA (children under 13) | We are a business tool. Signup now requires a checkbox: 18 or older, authorized for the business, agrees to Terms and Privacy. The agreement and terms version are written to the activity log. Employees only join by employer invite and see the Terms link when setting a password. | Done |
| 2 | Google Fonts (GDPR) | We already use system fonts, and the CSP only allows fonts from our own site. A test now fails if anyone adds Google Fonts or another font CDN. | Already fine |
| 3 | Session replay (California CIPA wiretap) | No analytics or session replay is installed. A test now fails if PostHog, Hotjar, FullStory, LogRocket, Clarity, Vercel Analytics, GTM or Sentry Replay are added. If you ever add one, get consent first and mask every input (SSNs, bank numbers). | Already fine |
| 4 | CAN-SPAM (marketing email) | Every email we send today (invites, password resets, payroll reminders, paperwork) is transactional, so the rule does not apply. For future marketing mail, `marketingEmail()` in `src/lib/email.ts` refuses to build without an unsubscribe link and a postal address, and adds one-click unsubscribe headers. | Ready; needs address |
| 5 | Auto-renewal (California and other states) | Renewal and cancellation terms now sit right above the Create company button, on Pricing, and on Plan and billing, and in the Terms. Plan and billing has a Cancel my plan button (email for now). | Done |
| 6 | DMCA safe harbor | Uploads are payroll files (CSV time imports, retirement reports, punch photos), not public content, so risk is low. The Terms include a copyright complaint process. Registering an agent costs $6 and is still worth doing. | Steps below |

## Before your first marketing email

1. Set `COMPANY_POSTAL_ADDRESS` in Vercel (a street address, a USPS PO box, or a registered private mailbox), for example `White Oak Payroll, 123 Main St, Portland, OR 97201`.
2. Build an unsubscribe page and an opt-out list (one database flag per email), and honor opt-outs within 10 business days.
3. Send with `marketingEmail()`, never `buttonEmail()`.
4. Never put ads or promotions inside pay stub, invite or reminder emails: that can turn them into marketing email.

## Registering a DMCA agent (about 15 minutes, $6, renew every 3 years)

1. Go to https://dmca.copyright.gov and create a user account (registration happens under a business entity, not you personally).
2. Choose "Register a new designated agent". Enter the service provider's legal name (your company, e.g. the LLC that owns White Oak), its address, and alternate names: "White Oak Payroll" and "whiteoakpayroll.com".
3. Enter the agent: a person or role (e.g. "Copyright Agent"), a mailing address (PO box is OK), phone, and email such as hello@whiteoakpayroll.com.
4. Pay the $6 fee by card. Save the PDF confirmation.
5. Put the same agent contact in the "Copyright complaints" section of the Terms (`src/app/terms/page.tsx`).
6. Set a calendar reminder: the registration expires after 3 years unless renewed.

## Still open for Gabriel or a lawyer

- Legal entity name and governing-law state for the Terms (not filled in yet).
- Whether to promise covering tax penalties caused by our errors (many payroll competitors do; left out until decided).
- Price-change notice period (Terms say 30 days).
- A fully in-app cancel flow once Stripe billing exists. California's 2025 rules expect online cancellation to be as easy as online signup.
