import { CURRENT_METHODS, LAUNCH_STATES, US_STATES, type CurrentMethod } from "./scorecard";

/**
 * Leads from the marketing site: scorecard takers, the waitlist for states White Oak does not run
 * payroll in yet, and bookkeepers or accountants who want to resell White Oak as a bureau.
 * Pure validation here; the server actions in src/app/(growth) save them.
 */
export type LeadKindKey = "SCORECARD" | "STATE_WAITLIST" | "BUREAU_PARTNER";

export const LEAD_KIND_LABEL: Record<LeadKindKey, string> = {
  SCORECARD: "Scorecard",
  STATE_WAITLIST: "State waitlist",
  BUREAU_PARTNER: "Bureau partner",
};

export interface LeadInput {
  kind: LeadKindKey;
  email: string;
  name: string;
  businessName: string;
  state: string;
  employees: number | null;
  clientCount: number | null;
  currentMethod: CurrentMethod | null;
  note: string;
  newsOptIn: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (s: string, n: number) => s.trim().slice(0, n);
function count(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 && n <= 100_000 ? n : NaN;
}

/** A filled-in hidden field means a bot; drop the submission quietly. */
export const isBot = (get: (name: string) => unknown) => String(get("website") ?? "").trim() !== "";

/** Reads and checks a lead form. Returns the lead, or a message to show the visitor. */
export function parseLead(kind: LeadKindKey, get: (name: string) => unknown): { lead: LeadInput } | { error: string } {
  const email = clip(String(get("email") ?? ""), 200).toLowerCase();
  const name = clip(String(get("name") ?? ""), 120);
  const businessName = clip(String(get("businessName") ?? ""), 160);
  const state = String(get("state") ?? "").trim().toUpperCase();
  const employees = count(get("employees"));
  const clientCount = count(get("clientCount"));
  const method = String(get("currentMethod") ?? "");
  const note = clip(String(get("note") ?? ""), 1000);
  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  if (!name) return { error: "Enter your name." };
  if (Number.isNaN(employees) || Number.isNaN(clientCount)) return { error: "Enter the number of people as a whole number." };
  if (kind === "STATE_WAITLIST") {
    if (!US_STATES[state]) return { error: "Choose your state." };
    if ((LAUNCH_STATES as readonly string[]).includes(state)) return { error: `White Oak already runs payroll in ${US_STATES[state]}. You can sign up now.` };
  } else if (state && !US_STATES[state]) {
    return { error: "Choose your state." };
  }
  if (kind === "SCORECARD" && !state) return { error: "Choose your state." };
  if (kind === "BUREAU_PARTNER" && !businessName) return { error: "Enter your firm's name." };
  return {
    lead: {
      kind,
      email,
      name,
      businessName,
      state,
      employees,
      clientCount,
      currentMethod: method in CURRENT_METHODS ? (method as CurrentMethod) : null,
      note,
      newsOptIn: get("newsOptIn") === "yes",
    },
  };
}

/** Waitlist demand by state, biggest first, for deciding which state to launch next. */
export function demandByState(rows: { state: string | null; employees: number | null }[]) {
  const by = new Map<string, { state: string; name: string; leads: number; people: number }>();
  for (const r of rows) {
    if (!r.state) continue;
    const e = by.get(r.state) ?? { state: r.state, name: US_STATES[r.state] ?? r.state, leads: 0, people: 0 };
    e.leads += 1;
    e.people += r.employees ?? 0;
    by.set(r.state, e);
  }
  return [...by.values()].sort((a, b) => b.leads - a.leads || b.people - a.people || a.state.localeCompare(b.state));
}

/** The unsubscribe link to pass to marketingEmail for a lead. */
export const leadUnsubscribeUrl = (appUrl: string, token: string) => `${appUrl.replace(/\/+$/, "")}/unsubscribe/${encodeURIComponent(token)}`;
