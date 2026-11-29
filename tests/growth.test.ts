import { describe, expect, it } from "vitest";
import { QUESTIONS, readAnswers, scoreAnswers, stateNotes, type Answer } from "@/lib/growth/scorecard";
import { demandByState, isBot, leadUnsubscribeUrl, parseLead } from "@/lib/growth/leads";

const all = (a: Answer) => Object.fromEntries(QUESTIONS.map((q) => [q.id, a]));
const form = (o: Record<string, string>) => (k: string) => o[k] ?? null;

describe("payroll readiness scorecard", () => {
  it("scores all yes as 100 and ready, with nothing to fix", () => {
    const r = scoreAnswers(all("yes"));
    expect(r.score).toBe(100);
    expect(r.band).toBe("ready");
    expect(r.fixes).toEqual([]);
    expect(r.areas.every((a) => a.score === 100)).toBe(true);
  });

  it("scores all no as 0 and at risk, all not sure as 50", () => {
    expect(scoreAnswers(all("no"))).toMatchObject({ score: 0, band: "risk" });
    expect(scoreAnswers(all("unsure"))).toMatchObject({ score: 50, band: "risk" });
  });

  it("puts the costliest fixes first, a no before a not sure", () => {
    const r = scoreAnswers({ ...all("yes"), records: "no", deposits: "unsure", quarterlies: "no" });
    expect(r.fixes.map((f) => f.id)).toEqual(["quarterlies", "deposits", "records"]);
    expect(r.band).toBe("gaps");
  });

  it("reads missing or junk answers as not sure", () => {
    const a = readAnswers(form({ q_deposits: "yes", q_records: "maybe" }));
    expect(a.deposits).toBe("yes");
    expect(a.records).toBe("unsure");
    expect(Object.keys(a)).toHaveLength(QUESTIONS.length);
  });

  it("gives state notes for launch states only", () => {
    expect(stateNotes("CT", 6)[0]).toMatch(/must offer MyCTSavings/);
    expect(stateNotes("CT", 2)[0]).toMatch(/Once you have 5/);
    expect(stateNotes("TX", 3)).toEqual([]);
  });
});

describe("lead forms", () => {
  const base = { email: "Owner@Example.com ", name: "Dana" };

  it("cleans a scorecard lead and only opts in to news when ticked", () => {
    const r = parseLead("SCORECARD", form({ ...base, state: "or", employees: "7", currentMethod: "hand" }));
    expect(r).toMatchObject({ lead: { email: "owner@example.com", state: "OR", employees: 7, currentMethod: "hand", newsOptIn: false } });
    expect(parseLead("SCORECARD", form({ ...base, state: "OR", newsOptIn: "yes" }))).toMatchObject({ lead: { newsOptIn: true } });
  });

  it("refuses bad input", () => {
    expect(parseLead("SCORECARD", form({ ...base, email: "nope", state: "OR" }))).toEqual({ error: "Enter a valid email address." });
    expect(parseLead("SCORECARD", form({ ...base }))).toEqual({ error: "Choose your state." });
    expect(parseLead("SCORECARD", form({ ...base, state: "OR", employees: "2.5" }))).toHaveProperty("error");
    expect(parseLead("BUREAU_PARTNER", form({ ...base }))).toEqual({ error: "Enter your firm's name." });
  });

  it("sends launch-state visitors to sign up instead of the waitlist", () => {
    expect(parseLead("STATE_WAITLIST", form({ ...base, state: "NY" }))).toEqual({ error: "White Oak already runs payroll in New York. You can sign up now." });
    expect(parseLead("STATE_WAITLIST", form({ ...base, state: "TX" }))).toMatchObject({ lead: { state: "TX" } });
  });

  it("drops bots that fill the hidden field", () => {
    expect(isBot(form({ website: "http://spam" }))).toBe(true);
    expect(isBot(form({}))).toBe(false);
  });

  it("ranks waitlist states by sign-ups, then people paid", () => {
    const d = demandByState([
      { state: "TX", employees: 3 },
      { state: "NJ", employees: 40 },
      { state: "TX", employees: null },
      { state: "WA", employees: 2 },
      { state: null, employees: 9 },
    ]);
    expect(d.map((x) => [x.state, x.leads, x.people])).toEqual([["TX", 2, 3], ["NJ", 1, 40], ["WA", 1, 2]]);
  });

  it("builds the unsubscribe link", () => {
    expect(leadUnsubscribeUrl("https://whiteoakpayroll.com/", "a b")).toBe("https://whiteoakpayroll.com/unsubscribe/a%20b");
  });
});
