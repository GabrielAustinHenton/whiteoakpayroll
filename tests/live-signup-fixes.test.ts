import { describe, expect, it } from "vitest";
import { fridayBefore, isWeekend, suggestedFirstPayday } from "@/lib/app/periods";
import { runChecks } from "@/lib/app/run-checks";
import { encryptionKeyProblem } from "@/lib/security/field-crypto";
import { isValidRouting } from "@/lib/money-movement/nacha";

describe("first payday", () => {
  it("suggests a Friday at least a week out, never a weekend", () => {
    // 2026-11-29 is a Sunday; the old default (today + 7) was Sunday Dec 6.
    expect(suggestedFirstPayday("2026-11-29")).toBe("2026-12-11");
    expect(suggestedFirstPayday("2026-11-27")).toBe("2026-12-04"); // a Friday: exactly 7 days later
    for (let d = 1; d <= 28; d++) expect(isWeekend(suggestedFirstPayday(`2026-02-${String(d).padStart(2, "0")}`))).toBe(false);
  });

  it("spots weekends and moves them to the Friday before", () => {
    expect(isWeekend("2026-12-06")).toBe(true);
    expect(isWeekend("2026-12-05")).toBe(true);
    expect(isWeekend("2026-12-04")).toBe(false);
    expect(fridayBefore("2026-12-06")).toBe("2026-12-04");
    expect(fridayBefore("2026-12-05")).toBe("2026-12-04");
    expect(fridayBefore("2026-12-04")).toBe("2026-12-04");
  });
});

describe("pay run with only contractors", () => {
  const base = { today: "2026-11-29", payday: "2026-12-04", approveBy: "2026-12-02", periodStart: "2026-11-16", periodEnd: "2026-11-29", lines: [], waitingOnboarding: [] };
  it("is not flagged as empty when a contractor is being paid", () => {
    expect(runChecks({ ...base, contractorPayments: 1 }).map((f) => f.message)).not.toContain("Nobody is on this pay run.");
  });
  it("is flagged when nobody at all is on it", () => {
    expect(runChecks({ ...base, contractorPayments: 0 }).map((f) => f.message)).toContain("Nobody is on this pay run.");
  });
});

describe("routing numbers", () => {
  it("checks the ABA check digit", () => {
    expect(isValidRouting("110000000")).toBe(true);
    expect(isValidRouting("011000015")).toBe(true);
    expect(isValidRouting("123456789")).toBe(false);
    expect(isValidRouting("12345678")).toBe(false);
  });
});

describe("encryption key check", () => {
  it("is fine with the preview key, or a proper 32-byte base64 key", () => {
    expect(encryptionKeyProblem({ TEST_IDS_ONLY: "true" })).toBeNull();
    expect(encryptionKeyProblem({ FIELD_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64") })).toBeNull();
  });
  it("explains a badly formatted key (for example hex) instead of throwing", () => {
    expect(encryptionKeyProblem({ FIELD_ENCRYPTION_KEY: "ab".repeat(32) })).toMatch(/32 bytes, base64/);
  });
  it("explains a missing key once test IDs are off", () => {
    expect(encryptionKeyProblem({ TEST_IDS_ONLY: "false" })).toMatch(/not set/);
  });
});
