import { describe, expect, it } from "vitest";
import { RETURN_CODES, returnReason, rerouteStep } from "@/lib/app/returned-deposits";
import { buildTodos, type TodoFacts } from "@/lib/app/todos";

describe("returned direct deposits", () => {
  it("waits while the only account on file is the one that bounced", () => {
    expect(rerouteStep({ bouncedLast4: "1234" }, { paymentMethod: "DIRECT_DEPOSIT", bankLast4: "1234" })).toEqual({ kind: "wait" });
    expect(rerouteStep({ bouncedLast4: "1234" }, { paymentMethod: "DIRECT_DEPOSIT", bankLast4: null })).toEqual({ kind: "wait" });
  });

  it("resends to a new account as soon as there is one", () => {
    expect(rerouteStep({ bouncedLast4: "1234" }, { paymentMethod: "DIRECT_DEPOSIT", bankLast4: "9876" })).toEqual({ kind: "resend", toLast4: "9876" });
    // Unknown bounced account (recorded before we kept it): any account on file is tried.
    expect(rerouteStep({ bouncedLast4: null }, { paymentMethod: "DIRECT_DEPOSIT", bankLast4: "9876" })).toEqual({ kind: "resend", toLast4: "9876" });
  });

  it("pays by paper check when the employee switched to checks", () => {
    expect(rerouteStep({ bouncedLast4: "1234" }, { paymentMethod: "CHECK", bankLast4: "1234" })).toEqual({ kind: "check" });
    expect(rerouteStep({ bouncedLast4: "1234" }, { paymentMethod: "CHECK", bankLast4: "5555" })).toEqual({ kind: "check" });
  });

  it("explains the common return codes in plain words", () => {
    expect(returnReason("R03")).toMatch(/no account/i);
    expect(returnReason("R99")).toBe("Returned by the bank");
    expect(Object.keys(RETURN_CODES)).toContain("R02");
  });

  it("puts a waiting return at the top of the owner's to-dos and emails it", () => {
    const f: TodoFacts = {
      today: "2026-12-08",
      schedules: [],
      openRuns: [],
      employees: [],
      paidQuarters: [],
      filed941: [],
      returnedDeposits: [{ id: "rd1", name: "Jamie Lee", employeeId: "e1", payRunId: "r1", amountCents: 81234, returnedOn: "2026-12-07" }],
    };
    const [t] = buildTodos(f);
    expect(t).toMatchObject({ key: "returned:rd1", href: "/payroll/r1", urgent: true, remind: true });
    expect(t.detail).toContain("$812.34");
  });
});
