import { db } from "@/lib/db";

/**
 * The unsubscribe link in every marketing email (see marketingEmail and leadUnsubscribeUrl).
 * GET shows a one-button page, so link scanners that open URLs never unsubscribe anyone.
 * POST unsubscribes: from that button, or from the mail app's one-click unsubscribe (RFC 8058).
 * Turns news off for every list that email address is on.
 */
const page = (title: string, body: string) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · White Oak Payroll</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 16px;color:#1f2a24;background:#fbfaf7}a{color:#2f5d3a}button{font:inherit;padding:8px 14px;background:#2f5d3a;color:#fff;border:0;border-radius:6px;cursor:pointer}@media(prefers-color-scheme:dark){body{background:#141a16;color:#e8ece9}a{color:#8fc79b}}</style></head>
<body><p><a href="/">White Oak Payroll</a></p><h1>${title}</h1>${body}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );

export async function GET() {
  return page("Unsubscribe from White Oak news", `<form method="post"><button type="submit">Unsubscribe me</button></form>`);
}

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lead = await db.lead.findUnique({ where: { unsubscribeToken: token } }).catch(() => null);
  if (lead) await db.lead.updateMany({ where: { email: lead.email }, data: { newsOptIn: false, unsubscribedAt: new Date() } });
  return page("You are unsubscribed", `<p>You will not get White Oak news emails anymore. Emails about your own payroll account still arrive.</p>`);
}
