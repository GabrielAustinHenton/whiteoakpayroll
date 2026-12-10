import type { Cents } from "../money";
import { roundCents } from "../tax-engine/types";
import { inYear, sumLines, type PaycheckRecord } from "./records";

/**
 * Form 944, Employer's ANNUAL Federal Tax Return. Filed instead of four 941s only by employers the
 * IRS has told in writing to file 944 (generally $1,000 or less of employment tax a year).
 * Line numbers follow the 2026 form.
 */
export interface Form944 {
  year: number;
  line1_wages: Cents;
  line2_incomeTaxWithheld: Cents;
  line4a_ssWages: Cents;
  line4a_ssTax: Cents;
  line4b_ssTips: Cents;
  line4b_ssTipsTax: Cents;
  line4c_medicareWages: Cents;
  line4c_medicareTax: Cents;
  line4d_addlMedicareWages: Cents;
  line4d_addlMedicareTax: Cents;
  line4e_total: Cents;
  line5_totalBeforeAdjustments: Cents;
  /** Current year's adjustments (fractions of cents). */
  line6_adjustments: Cents;
  line7_totalAfterAdjustments: Cents;
  line9_totalAfterCredits: Cents;
  line10_deposits: Cents;
  line11_balanceDue: Cents;
  line12a_overpayment: Cents;
  /** Line 13a-13l: liability by month (required when line 9 is $2,500 or more). */
  monthlyLiability: Cents[];
}

const LIABILITY_IDS = ["federal_income", "social_security", "medicare", "additional_medicare", "social_security_er", "medicare_er"];

export function form944(all: PaycheckRecord[], year: number, deposits: Cents): Form944 {
  const recs = inYear(all, year);
  const ssWages = sumLines(recs, "social_security", "taxableWages");
  const medWages = sumLines(recs, "medicare", "taxableWages");
  const addlTax = sumLines(recs, "additional_medicare");
  const addlWages = roundCents(addlTax / 0.009);
  const ss = roundCents(ssWages * 0.124);
  const med = roundCents(medWages * 0.029);
  const addl = roundCents(addlWages * 0.009);
  const line4e = ss + med + addl;
  const line2 = sumLines(recs, "federal_income");
  const line5 = line2 + line4e;
  const actualFica =
    sumLines(recs, "social_security") + sumLines(recs, "social_security_er") + sumLines(recs, "medicare") + sumLines(recs, "medicare_er") + addlTax;
  const line6 = actualFica - line4e;
  const line7 = line5 + line6;
  const line9 = line7;

  const monthly: Cents[] = Array(12).fill(0);
  for (const r of recs) {
    const m = Number(r.payday.slice(5, 7)) - 1;
    monthly[m] += r.result.lines.filter((l) => LIABILITY_IDS.includes(l.id)).reduce((s, l) => s + l.amount, 0);
  }

  return {
    year,
    line1_wages: sumLines(recs, "federal_income", "taxableWages"),
    line2_incomeTaxWithheld: line2,
    line4a_ssWages: ssWages,
    line4a_ssTax: ss,
    line4b_ssTips: 0,
    line4b_ssTipsTax: 0,
    line4c_medicareWages: medWages,
    line4c_medicareTax: med,
    line4d_addlMedicareWages: addlWages,
    line4d_addlMedicareTax: addl,
    line4e_total: line4e,
    line5_totalBeforeAdjustments: line5,
    line6_adjustments: line6,
    line7_totalAfterAdjustments: line7,
    line9_totalAfterCredits: line9,
    line10_deposits: deposits,
    line11_balanceDue: Math.max(0, line9 - deposits),
    line12a_overpayment: Math.max(0, deposits - line9),
    monthlyLiability: monthly,
  };
}
