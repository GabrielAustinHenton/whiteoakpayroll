import { describe, expect, it } from "vitest";
import { dueOn, scheduleStatus, type ScheduleRule } from "@/lib/app/scheduled-contractor-payments";

const base: ScheduleRule = { repeat: "EVERY_PAYDAY", startOn: "2026-12-04", endOn: null, active: true, contractorActive: true, alreadyOn: [] };

describe("scheduled contractor payments", () => {
  it("pays every payday from the start date until the end date", () => {
    expect(dueOn(base, "2026-11-20")).toBe(false);
    expect(dueOn(base, "2026-12-04")).toBe(true);
    expect(dueOn({ ...base, alreadyOn: ["2026-12-04"] }, "2026-12-04")).toBe(false);
    expect(dueOn({ ...base, alreadyOn: ["2026-12-04"] }, "2026-12-18")).toBe(true);
    expect(dueOn({ ...base, endOn: "2026-12-31" }, "2027-01-01")).toBe(false);
  });

  it("pays a monthly payment on the first payday of each month only", () => {
    const m = { ...base, repeat: "MONTHLY" as const };
    expect(dueOn(m, "2026-12-04")).toBe(true);
    expect(dueOn({ ...m, alreadyOn: ["2026-12-04"] }, "2026-12-18")).toBe(false);
    expect(dueOn({ ...m, alreadyOn: ["2026-12-04"] }, "2027-01-01")).toBe(true);
  });

  it("pays a one-time payment once, on the first payday on or after its date", () => {
    const o = { ...base, repeat: "ONCE" as const, startOn: "2026-12-10" };
    expect(dueOn(o, "2026-12-04")).toBe(false);
    expect(dueOn(o, "2026-12-18")).toBe(true);
    expect(dueOn({ ...o, alreadyOn: ["2026-12-18"] }, "2027-01-01")).toBe(false);
  });

  it("skips stopped schedules and contractors who were ended", () => {
    expect(dueOn({ ...base, active: false }, "2026-12-04")).toBe(false);
    expect(dueOn({ ...base, contractorActive: false }, "2026-12-04")).toBe(false);
  });

  it("reports whether a schedule is still running", () => {
    expect(scheduleStatus({ repeat: "ONCE", endOn: null, active: true }, [], "2026-12-01")).toBe("active");
    expect(scheduleStatus({ repeat: "ONCE", endOn: null, active: true }, ["2026-12-04"], "2026-12-05")).toBe("done");
    expect(scheduleStatus({ repeat: "MONTHLY", endOn: "2026-12-31", active: true }, [], "2027-01-02")).toBe("done");
    expect(scheduleStatus({ repeat: "MONTHLY", endOn: null, active: false }, ["2026-12-04"], "2027-01-02")).toBe("stopped");
  });
});
