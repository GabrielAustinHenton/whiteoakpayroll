/**
 * The guided setup for a self-serve owner, in the order a first-time employer needs it.
 * Pure so it can be tested; the wizard page loads the facts.
 */

export type SetupStepId = "company" | "states" | "schedule" | "bank" | "people" | "payroll";

export interface SetupStep {
  id: SetupStepId;
  title: string;
  /** Why it's needed, in one plain sentence. */
  why: string;
  done: boolean;
  /** Required before the first payroll can run. */
  required: boolean;
}

export interface SetupFacts {
  /** EIN and street address are on file (signup asks only for the company name and state). */
  companyDetails: boolean;
  /** States where the company or its employees work. */
  workStates: string[];
  stateAccounts: string[];
  schedules: number;
  bank: boolean;
  people: number;
  /** Employees who were emailed to fill in their own details and haven't yet: not payable until they do. */
  waitingOn?: string[];
  paidRuns: number;
}

export function setupSteps(f: SetupFacts): SetupStep[] {
  const missingStates = f.workStates.filter((s) => !f.stateAccounts.includes(s));
  const waiting = f.waitingOn ?? [];
  // Someone can be paid: an employee whose details are in, or a contractor.
  const payable = f.people - waiting.length;
  return [
    { id: "company", title: "Add your EIN and address", why: "Your legal name, EIN and address go on every tax form and paystub.", done: f.companyDetails, required: true },
    {
      id: "states",
      title: "Add your state tax accounts",
      why: missingStates.length ? `We need your ${missingStates.join(", ")} withholding and unemployment accounts to withhold and file state taxes.` : "Your state withholding and unemployment accounts let us withhold and file state taxes.",
      done: f.stateAccounts.length > 0 && missingStates.length === 0,
      required: true,
    },
    { id: "schedule", title: "Choose how often you pay", why: "Your pay schedule sets every payday and pay period, and we check it against state pay-frequency rules.", done: f.schedules > 0, required: true },
    { id: "bank", title: "Connect the bank account payroll comes from", why: "Paychecks and taxes are drawn from this account a few days before each payday.", done: f.bank, required: true },
    {
      id: "people",
      title: "Add your team",
      why: f.people > 0 && payable <= 0
        ? `Waiting on ${listNames(waiting)} to fill in their details. They can't be paid until then; we email you when they finish.`
        : "Add employees and contractors. Employees can fill in their own tax forms and bank details.",
      done: payable > 0,
      required: true,
    },
    { id: "payroll", title: "Run your first payroll", why: "Review every paycheck and the total cash needed, then approve.", done: f.paidRuns > 0, required: false },
  ];
}

const listNames = (n: string[]) => (n.length <= 2 ? n.join(" and ") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`);

/** The step to show: the one asked for, else the first one not done. */
export function currentStep(steps: SetupStep[], asked?: string): SetupStep {
  return steps.find((s) => s.id === asked) ?? steps.find((s) => !s.done) ?? steps[steps.length - 1];
}

export const setupReady = (steps: SetupStep[]) => steps.filter((s) => s.required).every((s) => s.done);
