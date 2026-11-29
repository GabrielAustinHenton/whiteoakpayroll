/**
 * Legal text shown in more than one place, kept together so the wording on the signup button,
 * the pricing page, the billing page and the Terms always matches.
 * Not legal advice: have a lawyer review before charging real customers.
 */

/** Bump when the Terms or Privacy Policy change in a way people should agree to again. */
export const TERMS_VERSION = "2026-11-29";

export const SUPPORT_EMAIL = "hello@whiteoakpayroll.com";

/** Auto-renewal terms, shown right next to every button that starts a paid plan. */
export const RENEWAL_TERMS =
  "Month to month, no contract. Your plan renews automatically each month and is billed for the people on payroll that month " +
  "($30 for 1 to 5 people, plus $20 for each further 5). Cancel any time from Plan and billing or by emailing " +
  `${SUPPORT_EMAIL}; it stops at the end of the month you cancel in, and you are not billed again.`;

/**
 * The postal address CAN-SPAM requires in every commercial (marketing) email.
 * Set COMPANY_POSTAL_ADDRESS in Vercel, e.g. "White Oak Payroll, 123 Main St, Portland, OR 97201".
 * A PO box registered with USPS or a commercial mail receiving agency also counts.
 */
export const postalAddress = () => (process.env.COMPANY_POSTAL_ADDRESS || "").trim();
