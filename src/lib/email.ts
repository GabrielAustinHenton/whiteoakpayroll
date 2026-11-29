/**
 * Outgoing email through Resend (https://resend.com), with plain fetch so there is no SDK to keep
 * up to date. Configure with:
 *   RESEND_API_KEY  the API key from Resend
 *   EMAIL_FROM      a sender on a domain verified in Resend, e.g. "White Oak Payroll <hello@whiteoakpayroll.com>"
 *   APP_URL         the site address used in links (default https://whiteoakpayroll.com)
 * Without RESEND_API_KEY nothing is sent and callers fall back to showing the link on screen.
 */

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
}

export type SendResult = { sent: true; id?: string } | { sent: false; reason: string };

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export function appUrl(): string {
  return (process.env.APP_URL || "https://whiteoakpayroll.com").replace(/\/+$/, "");
}

export async function sendEmail(msg: Email): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: "Email is not set up yet (RESEND_API_KEY)." };
  const from = process.env.EMAIL_FROM || "White Oak Payroll <hello@whiteoakpayroll.com>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, text: msg.text, html: msg.html, ...(msg.headers ? { headers: msg.headers } : {}) }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) return { sent: false, reason: `Email failed: ${body.message ?? res.status}` };
    return { sent: true, id: body.id };
  } catch (e) {
    return { sent: false, reason: `Email failed: ${(e as Error).message}` };
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A short email with one button. */
export function buttonEmail(o: { to: string; subject: string; lines: string[]; button: string; url: string; after?: string[] }): Email {
  const text = [...o.lines, "", `${o.button}: ${o.url}`, "", ...(o.after ?? [])].join("\n").trim();
  const p = (l: string) => `<p style="margin:0 0 14px">${esc(l)}</p>`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#1f2a24;max-width:520px">
<p style="margin:0 0 18px;font-weight:700;color:#2f5d3a">White Oak Payroll</p>
${o.lines.map(p).join("\n")}
<p style="margin:22px 0"><a href="${esc(o.url)}" style="background:#2f5d3a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block">${esc(o.button)}</a></p>
${(o.after ?? []).map(p).join("\n")}
<p style="margin:18px 0 0;font-size:12px;color:#6b756f">If the button does not work, paste this into your browser: ${esc(o.url)}</p>
</div>`;
  return { to: o.to, subject: o.subject, text, html };
}

/**
 * A commercial (marketing) email, such as a launch announcement or newsletter. CAN-SPAM requires each
 * one to carry a working unsubscribe link and the sender's postal address, so this refuses to build
 * without them. Pay stubs, invites, password resets and payroll reminders are transactional and use
 * buttonEmail instead. Before the first campaign, keep an opt-out list and honor it within 10 business days.
 */
export function marketingEmail(o: { to: string; subject: string; lines: string[]; unsubscribeUrl: string; postalAddress: string }): Email & { headers: Record<string, string> } {
  const address = o.postalAddress.trim();
  if (!address) throw new Error("Marketing email needs a postal address (set COMPANY_POSTAL_ADDRESS).");
  if (!/^https:\/\//.test(o.unsubscribeUrl)) throw new Error("Marketing email needs an https unsubscribe link.");
  const footer = [`You are getting this because you signed up for White Oak Payroll news. Unsubscribe: ${o.unsubscribeUrl}`, address];
  const text = [...o.lines, "", "--", ...footer].join("\n");
  const p = (l: string) => `<p style="margin:0 0 14px">${esc(l)}</p>`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#1f2a24;max-width:560px">
<p style="margin:0 0 18px;font-weight:700;color:#2f5d3a">White Oak Payroll</p>
${o.lines.map(p).join("\n")}
<p style="margin:24px 0 0;font-size:12px;color:#6b756f">You are getting this because you signed up for White Oak Payroll news. <a href="${esc(o.unsubscribeUrl)}" style="color:#6b756f">Unsubscribe</a>.<br>${esc(address)}</p>
</div>`;
  return {
    to: o.to,
    subject: o.subject,
    text,
    html,
    // One-click unsubscribe in Gmail and Yahoo (RFC 8058); bulk senders are required to support it.
    headers: { "List-Unsubscribe": `<${o.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}
