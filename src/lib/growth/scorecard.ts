/**
 * Payroll Readiness Scorecard: a 2-minute quiz on the marketing site (/scorecard) that tells a small
 * business owner how exposed they are to payroll penalties, and which fixes matter most.
 *
 * It is the "scorecard" lead magnet from Daniel Priestley's playbook: the owner gets real value
 * (a score and a short fix list for their state), and White Oak learns who they are, how many people
 * they pay and how they pay them today. Pure functions only, so it is easy to test and to change.
 */

export type Answer = "yes" | "unsure" | "no";
export const ANSWERS: Answer[] = ["yes", "unsure", "no"];

export interface Question {
  id: string;
  area: AreaKey;
  text: string;
  /** Why a "no" hurts, in one line. */
  risk: string;
  /** What White Oak does about it. */
  whiteOak: string;
  /** 3 = penalties pile up fast (deposits, filings), 1 = good practice. Orders the fix list. */
  weight: 1 | 2 | 3;
}

export type AreaKey = "setup" | "taxes" | "workers" | "state";
export const AREAS: Record<AreaKey, string> = {
  setup: "Registrations and new hires",
  taxes: "Tax deposits and filings",
  workers: "Workers and pay",
  state: "State rules and benefits",
};

export const QUESTIONS: Question[] = [
  {
    id: "registered",
    area: "setup",
    text: "Do you have an EIN, and are you registered for state withholding and unemployment tax in every state where your people work?",
    risk: "Without state accounts you cannot pay or file state taxes, and back taxes come with penalties and interest.",
    whiteOak: "The setup guide asks for each account number and tells you where to register if you do not have one yet.",
    weight: 3,
  },
  {
    id: "newHireForms",
    area: "setup",
    text: "Does every new hire fill out a W-4, your state's withholding form and an I-9 before their first payday?",
    risk: "Missing W-4s force the highest withholding, and missing I-9s carry fines per employee.",
    whiteOak: "New hires fill out their W-4, state form and I-9 online, and they are kept with the employee.",
    weight: 2,
  },
  {
    id: "newHireReport",
    area: "setup",
    text: "Do you report every new hire to your state within its deadline (usually 20 days)?",
    risk: "States fine employers for late new-hire reports.",
    whiteOak: "Adding an employee reminds you of the new-hire report and its due date.",
    weight: 1,
  },
  {
    id: "deposits",
    area: "taxes",
    text: "Do you deposit payroll taxes on the IRS schedule (monthly or semiweekly), not just when you file?",
    risk: "Late deposits cost 2% to 15% of the tax due, the most common payroll penalty.",
    whiteOak: "Every pay run figures the deposit and its due date, and the to-do list warns you before it is late.",
    weight: 3,
  },
  {
    id: "quarterlies",
    area: "taxes",
    text: "Did you file every Form 941 (quarterly) and Form 940 (yearly) on time last year?",
    risk: "Late 941s cost 5% of the unpaid tax for each month late, up to 25%.",
    whiteOak: "White Oak fills in your 941, 940 and state returns from your pay runs and keeps a copy of each.",
    weight: 3,
  },
  {
    id: "yearEnd",
    area: "taxes",
    text: "Were W-2s and 1099-NECs given to your people and filed with the SSA and IRS by January 31?",
    risk: "Late or missing W-2s and 1099s are fined per form, and the fines grow the later you file.",
    whiteOak: "W-2s, W-3, 1099-NECs and the 1096 are made from the year's payroll with no year-end fee.",
    weight: 2,
  },
  {
    id: "contractors",
    area: "workers",
    text: "Is every contractor truly independent (they choose their own hours and methods), and do you have a W-9 for each?",
    risk: "Calling an employee a contractor means back payroll taxes, penalties and state fines.",
    whiteOak: "Contractors fill in a W-9 online, are paid by direct deposit, and get their 1099-NEC automatically.",
    weight: 2,
  },
  {
    id: "overtime",
    area: "workers",
    text: "Do you pay hourly employees 1.5 times their rate after 40 hours, and keep their time records?",
    risk: "Unpaid overtime is owed back for up to 3 years, often doubled.",
    whiteOak: "The Time Tracking add-on records punches and puts overtime on the pay run for you.",
    weight: 2,
  },
  {
    id: "frequency",
    area: "workers",
    text: "Do you pay on a schedule your state allows (for example weekly or every two weeks for hourly staff in CT and MA)?",
    risk: "Paying too rarely breaks state wage-payment law even when every dollar is paid.",
    whiteOak: "Pay schedules only offer the frequencies your state allows for each kind of worker.",
    weight: 1,
  },
  {
    id: "retirement",
    area: "state",
    text: "Do you know whether your state requires you to offer a retirement plan or sign your staff up for the state program?",
    risk: "Connecticut, Oregon and New York have state retirement mandates with penalties for employers who ignore them.",
    whiteOak: "White Oak tells you if your state's program applies and takes the contributions out of each paycheck.",
    weight: 1,
  },
  {
    id: "paidLeave",
    area: "state",
    text: "Are you withholding and paying your state's paid family leave program (CT Paid Leave, MA PFML, Paid Leave Oregon or NY PFL)?",
    risk: "Unpaid paid-leave contributions are owed back by the employer, with interest.",
    whiteOak: "Paid-leave contributions are figured on every paycheck and included in your state filings.",
    weight: 2,
  },
  {
    id: "records",
    area: "state",
    text: "Do you keep payroll records for at least 4 years, and could you find a pay stub from last year in under 5 minutes?",
    risk: "Auditors ask for years of records, and missing ones count against you.",
    whiteOak: "Every pay stub, filing and form is archived and can be downloaded any time.",
    weight: 1,
  },
];

/** How they run payroll today. Tells Gabriel who he is competing with. */
export const CURRENT_METHODS = {
  hand: "By hand or a spreadsheet",
  accountant: "My accountant or bookkeeper",
  software: "Payroll software (Gusto, ADP, QuickBooks...)",
  none: "I have not run payroll yet",
} as const;
export type CurrentMethod = keyof typeof CURRENT_METHODS;

const POINTS: Record<Answer, number> = { yes: 2, unsure: 1, no: 0 };

export interface Fix {
  id: string;
  area: AreaKey;
  answer: Answer;
  risk: string;
  whiteOak: string;
}

export interface ScoreResult {
  /** 0 to 100. */
  score: number;
  band: "ready" | "gaps" | "risk";
  headline: string;
  areas: { key: AreaKey; label: string; score: number }[];
  /** Every "no" or "not sure", most expensive first. */
  fixes: Fix[];
}

export const BAND_HEADLINE: Record<ScoreResult["band"], string> = {
  ready: "Payroll-ready. Your payroll is in good shape.",
  gaps: "A few gaps. Nothing on fire, but a few things could turn into penalties.",
  risk: "At risk. Some of these are the penalties the IRS and states hand out most.",
};

/** Reads answers from a form (q_<id> = yes|unsure|no). Missing answers count as "unsure". */
export function readAnswers(get: (name: string) => unknown): Record<string, Answer> {
  const out: Record<string, Answer> = {};
  for (const q of QUESTIONS) {
    const v = String(get(`q_${q.id}`) ?? "");
    out[q.id] = (ANSWERS as string[]).includes(v) ? (v as Answer) : "unsure";
  }
  return out;
}

export function scoreAnswers(answers: Record<string, Answer>): ScoreResult {
  const pct = (qs: Question[]) => {
    const max = qs.length * POINTS.yes;
    const got = qs.reduce((s, q) => s + POINTS[answers[q.id] ?? "unsure"], 0);
    return max ? Math.round((got / max) * 100) : 100;
  };
  const score = pct(QUESTIONS);
  const band = score >= 85 ? "ready" : score >= 60 ? "gaps" : "risk";
  const areas = (Object.keys(AREAS) as AreaKey[]).map((key) => ({ key, label: AREAS[key], score: pct(QUESTIONS.filter((q) => q.area === key)) }));
  const fixes = QUESTIONS.filter((q) => (answers[q.id] ?? "unsure") !== "yes")
    .map((q, i) => ({ q, i }))
    // Weight first, then a "no" before a "not sure", then quiz order.
    .sort((a, b) => b.q.weight - a.q.weight || POINTS[answers[a.q.id] ?? "unsure"] - POINTS[answers[b.q.id] ?? "unsure"] || a.i - b.i)
    .map(({ q }) => ({ id: q.id, area: q.area, answer: answers[q.id] ?? "unsure", risk: q.risk, whiteOak: q.whiteOak }));
  return { score, band, headline: BAND_HEADLINE[band], areas, fixes };
}

/** One-line state notes shown with the results. Researched 2026-11-26; recheck before relying on them. */
export function stateNotes(state: string, employees: number | null): string[] {
  const n = employees ?? 0;
  switch (state) {
    case "CT":
      return [
        n >= 5
          ? "With 5 or more Connecticut employees and no retirement plan, you must offer MyCTSavings."
          : "Once you have 5 Connecticut employees and no retirement plan, you must offer MyCTSavings.",
        "CT Paid Leave takes 0.5% from each employee's pay, sent in quarterly.",
        "Connecticut wants weekly or bi-weekly pay; monthly needs the Labor Commissioner's approval.",
      ];
    case "MA":
      return [
        "MA PFML applies to every employer; with 25 or more people you also pay an employer share.",
        "Hourly staff must be paid weekly or every two weeks, and a fired employee is paid in full the same day.",
      ];
    case "OR":
      return [
        "Every Oregon employer without a retirement plan must offer OregonSaves.",
        "Paid Leave Oregon and the 0.1% statewide transit tax come out of every paycheck.",
      ];
    case "NY":
      return [
        "NY Paid Family Leave is withheld from employees; NYC and Yonkers residents also have local tax withheld.",
        "Manual workers must be paid weekly; other staff at least twice a month.",
      ];
    default:
      return [];
  }
}

/** White Oak's launch states. */
export const LAUNCH_STATES = ["CT", "MA", "OR", "NY"] as const;

export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};
