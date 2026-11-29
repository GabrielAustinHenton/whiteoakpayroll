import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { marketingEmail, sendEmail } from "@/lib/email";
import { RENEWAL_TERMS, postalAddress } from "@/lib/legal";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? sourceFiles(p) : /\.(tsx?|css|mjs)$/.test(n) ? [p] : [];
  });
}
const allSource = () => [...sourceFiles("src"), "next.config.ts", "package.json"].map((f) => [f, readFileSync(f, "utf8")] as const);

describe("marketing email (CAN-SPAM)", () => {
  const ok = { to: "a@example.com", subject: "We launched", lines: ["Hello"], unsubscribeUrl: "https://whiteoakpayroll.com/unsubscribe?t=x", postalAddress: "White Oak Payroll, 1 Main St, Portland, OR 97201" };

  it("puts the unsubscribe link and postal address in text and html, with one-click headers", () => {
    const m = marketingEmail(ok);
    for (const body of [m.text, m.html]) {
      expect(body).toContain("https://whiteoakpayroll.com/unsubscribe?t=x");
      expect(body).toContain("1 Main St, Portland");
    }
    expect(m.headers["List-Unsubscribe"]).toBe("<https://whiteoakpayroll.com/unsubscribe?t=x>");
    expect(m.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("refuses to build without a postal address or unsubscribe link", () => {
    expect(() => marketingEmail({ ...ok, postalAddress: " " })).toThrow(/postal address/);
    expect(() => marketingEmail({ ...ok, unsubscribeUrl: "" })).toThrow(/unsubscribe/);
  });

  it("passes the unsubscribe headers through to Resend", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const f = vi.fn(async () => new Response(JSON.stringify({ id: "em_1" }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    await sendEmail(marketingEmail(ok));
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string).headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("reads the postal address from COMPANY_POSTAL_ADDRESS", () => {
    vi.stubEnv("COMPANY_POSTAL_ADDRESS", "  PO Box 1, Hartford, CT 06101 ");
    expect(postalAddress()).toBe("PO Box 1, Hartford, CT 06101");
  });
});

describe("no third-party fonts or session recording (GDPR, CIPA)", () => {
  it("loads no fonts from Google or other font CDNs", () => {
    for (const [f, s] of allSource()) expect(s, f).not.toMatch(/fonts\.(googleapis|gstatic)\.com|use\.typekit|fonts\.bunny/);
  });

  it("ships no analytics or session replay scripts", () => {
    for (const [f, s] of allSource()) {
      expect(s, f).not.toMatch(/posthog|hotjar|fullstory|logrocket|clarity\.ms|mouseflow|smartlook|@vercel\/analytics|googletagmanager|gtag\(|@sentry\/replay|replayIntegration/i);
    }
  });

  it("only allows fonts from this site in the CSP", () => {
    expect(readFileSync("next.config.ts", "utf8")).toContain(`"font-src 'self' data:"`);
  });
});

describe("renewal terms (auto-renewal laws)", () => {
  it("say it renews, what it costs, and how to cancel", () => {
    expect(RENEWAL_TERMS).toMatch(/renews automatically each month/);
    expect(RENEWAL_TERMS).toMatch(/\$30/);
    expect(RENEWAL_TERMS).toMatch(/Cancel any time/);
  });

  it("sit next to the signup button and on pricing and billing", () => {
    const signup = readFileSync("src/app/signup/page.tsx", "utf8");
    expect(signup.indexOf("RENEWAL_TERMS}")).toBeGreaterThan(-1);
    expect(signup.indexOf("Create company")).toBeGreaterThan(signup.indexOf("RENEWAL_TERMS}"));
    expect(signup).toMatch(/name="attest"[^>]*required/);
    expect(readFileSync("src/app/pricing/page.tsx", "utf8")).toContain("{RENEWAL_TERMS}");
    expect(readFileSync("src/app/app/[companyId]/billing/page.tsx", "utf8")).toContain("{RENEWAL_TERMS}");
  });
});
