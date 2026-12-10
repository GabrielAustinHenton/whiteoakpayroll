import type { Form1096, Form1099Nec, Form941, Form944, W2, w3Totals } from "../../filings";
import type { FormW4_2026 } from "../../onboarding/w4";
import { amt, einParts, fillTemplate, fmtEin, fmtSsn, split, templateFieldNames, wholeDollars, type FieldValues } from "./fill";

/**
 * Field maps from White Oak's computed figures onto the official IRS fill-in PDFs.
 * Field names were read from the IRS files (see scripts in ./templates/README.md) and checked
 * against where each field sits on the printed page.
 */

export interface IrsEmployer {
  legalName: string;
  tradeName?: string | null;
  ein: string;
  address: { line1: string; city: string; state: string; zip: string };
  phone?: string;
}

export interface IrsPerson {
  name: string;
  ssn: string;
  address: { line1: string; city: string; state: string; zip: string };
}

const cityLine = (a: IrsEmployer["address"]) => `${a.city}, ${a.state} ${a.zip}`;

function splitName(full: string): { first: string; last: string; suffix: string } {
  const parts = full.trim().split(/\s+/);
  let suffix = "";
  if (parts.length > 2 && /^(jr|sr|ii|iii|iv)\.?$/i.test(parts[parts.length - 1])) suffix = parts.pop()!;
  const last = parts.length > 1 ? parts.pop()! : "";
  return { first: parts.join(" "), last, suffix };
}

/** Sets a dollars field and its cents field side by side. */
function money(v: FieldValues, dollarsField: string, centsField: string, cents: number | undefined, showZero = false) {
  const [d, c] = split(cents, showZero);
  v[dollarsField] = d;
  v[centsField] = c;
}

// ---- Form 941 ----------------------------------------------------------------------------------

export async function fill941(f: Form941, er: IrsEmployer, depositSchedule: "MONTHLY" | "SEMIWEEKLY" = "MONTHLY") {
  const P1 = "topmostSubform[0].Page1[0].";
  const H = `${P1}Header[0].EntityArea[0].`;
  const P2 = "topmostSubform[0].Page2[0].";
  const P3 = "topmostSubform[0].Page3[0].";
  const [e1, e2] = einParts(er.ein);
  const v: FieldValues = {
    [`${H}f1_1[0]`]: e1,
    [`${H}f1_2[0]`]: e2,
    [`${H}f1_3[0]`]: er.legalName,
    [`${H}f1_4[0]`]: er.tradeName ?? "",
    [`${H}f1_5[0]`]: er.address.line1,
    [`${H}f1_6[0]`]: er.address.city,
    [`${H}f1_7[0]`]: er.address.state,
    [`${H}f1_8[0]`]: er.address.zip,
    [`${P1}Header[0].ReportForQuarter[0].c1_1[${f.quarter - 1}]`]: true,
    [`${P1}f1_12[0]`]: String(f.line1_employees),
  };
  money(v, `${P1}f1_13[0]`, `${P1}f1_14[0]`, f.line2_wages, true);
  money(v, `${P1}f1_15[0]`, `${P1}f1_16[0]`, f.line3_incomeTaxWithheld, true);
  if (!f.line5a_ssWages && !f.line5c_medicareWages) v[`${P1}c1_3[0]`] = true;
  money(v, `${P1}f1_17[0]`, `${P1}f1_18[0]`, f.line5a_ssWages);
  money(v, `${P1}f1_19[0]`, `${P1}f1_20[0]`, f.line5a_ssTax);
  money(v, `${P1}f1_21[0]`, `${P1}f1_22[0]`, f.line5b_ssTips);
  money(v, `${P1}f1_23[0]`, `${P1}f1_24[0]`, f.line5b_ssTipsTax);
  money(v, `${P1}f1_25[0]`, `${P1}f1_26[0]`, f.line5c_medicareWages);
  money(v, `${P1}f1_27[0]`, `${P1}f1_28[0]`, f.line5c_medicareTax);
  money(v, `${P1}f1_29[0]`, `${P1}f1_30[0]`, f.line5d_addlMedicareWages);
  money(v, `${P1}f1_31[0]`, `${P1}f1_32[0]`, f.line5d_addlMedicareTax);
  money(v, `${P1}f1_33[0]`, `${P1}f1_34[0]`, f.line5e_total, true);
  money(v, `${P1}f1_37[0]`, `${P1}f1_38[0]`, f.line6_totalBeforeAdjustments, true);
  money(v, `${P1}f1_39[0]`, `${P1}f1_40[0]`, f.line7_fractionsOfCents);
  money(v, `${P1}f1_45[0]`, `${P1}f1_46[0]`, f.line10_totalAfterAdjustments, true);
  money(v, `${P1}f1_49[0]`, `${P1}f1_50[0]`, f.line12_totalAfterCredits, true);
  money(v, `${P1}f1_51[0]`, `${P1}f1_52[0]`, f.line13_deposits, true);
  money(v, `${P1}f1_53[0]`, `${P1}f1_54[0]`, f.line14_balanceDue);
  money(v, `${P1}f1_55[0]`, `${P1}f1_56[0]`, f.line15_overpayment);
  if (f.line15_overpayment) v[`${P1}c1_4[0]`] = true; // 15b: apply to next return

  // Page 2 header and Part 2 (line 16).
  v[`${P2}Name_ReadOrder[0].f1_3[0]`] = er.legalName;
  v[`${P2}EIN_Number[0].f1_1[0]`] = e1;
  v[`${P2}EIN_Number[0].f1_2[0]`] = e2;
  if (f.line12_totalAfterCredits < 2_500_00) {
    v[`${P2}c2_1[0]`] = true;
  } else if (depositSchedule === "SEMIWEEKLY") {
    v[`${P2}c2_1[2]`] = true; // Schedule B (Form 941) attached
  } else {
    v[`${P2}c2_1[1]`] = true;
    money(v, `${P2}f2_1[0]`, `${P2}f2_2[0]`, f.monthlyLiability[0], true);
    money(v, `${P2}f2_3[0]`, `${P2}f2_4[0]`, f.monthlyLiability[1], true);
    money(v, `${P2}f2_5[0]`, `${P2}f2_6[0]`, f.monthlyLiability[2], true);
    money(v, `${P2}f2_7[0]`, `${P2}f2_8[0]`, f.monthlyLiability.reduce((a, b) => a + b, 0), true);
  }
  // Part 4: no third-party designee.
  v[`${P2}c2_4[1]`] = true;

  // Form 941-V payment voucher, only when there is a balance due.
  const pages = [0, 1];
  if (f.line14_balanceDue > 0) {
    v[`${P3}EIN_Number[0].f1_1[0]`] = e1;
    v[`${P3}EIN_Number[0].f1_2[0]`] = e2;
    money(v, `${P3}f4_2[0]`, `${P3}f4_3[0]`, f.line14_balanceDue);
    v[`${P3}Line3_ReadOrder[0].c4_1[${f.quarter - 1}]`] = true;
    v[`${P3}f1_3[0]`] = er.legalName;
    v[`${P3}f4_5[0]`] = er.address.line1;
    v[`${P3}f4_6[0]`] = cityLine(er.address);
    pages.push(2);
  }
  return fillTemplate("f941", v, { pages, title: `Form 941 ${f.year} Q${f.quarter} - ${er.legalName}` });
}

// ---- Form 944 ----------------------------------------------------------------------------------

export async function fill944(f: Form944, er: IrsEmployer) {
  const P1 = "topmostSubform[0].Page1[0].";
  const H = `${P1}EntityArea[0].`;
  const P2 = "topmostSubform[0].Page2[0].";
  const P3 = "topmostSubform[0].Page3[0].";
  const [e1, e2] = einParts(er.ein);
  const v: FieldValues = {
    [`${H}EIN_F944[0].f1_1[0]`]: e1,
    [`${H}EIN_F944[0].f1_2[0]`]: e2,
    [`${H}f1_3[0]`]: er.legalName,
    [`${H}f1_4[0]`]: er.tradeName ?? "",
    [`${H}f1_5[0]`]: er.address.line1,
    [`${H}f1_6[0]`]: er.address.city,
    [`${H}f1_7[0]`]: er.address.state,
    [`${H}f1_8[0]`]: er.address.zip,
  };
  money(v, `${P1}f1_12[0]`, `${P1}f1_13[0]`, f.line1_wages, true);
  money(v, `${P1}f1_14[0]`, `${P1}f1_15[0]`, f.line2_incomeTaxWithheld, true);
  if (!f.line4a_ssWages && !f.line4c_medicareWages) v[`${P1}c1_1[0]`] = true;
  money(v, `${P1}f1_16[0]`, `${P1}f1_17[0]`, f.line4a_ssWages);
  money(v, `${P1}f1_18[0]`, `${P1}f1_19[0]`, f.line4a_ssTax);
  money(v, `${P1}f1_20[0]`, `${P1}f1_21[0]`, f.line4b_ssTips);
  money(v, `${P1}f1_22[0]`, `${P1}f1_23[0]`, f.line4b_ssTipsTax);
  money(v, `${P1}f1_24[0]`, `${P1}f1_25[0]`, f.line4c_medicareWages);
  money(v, `${P1}f1_26[0]`, `${P1}f1_27[0]`, f.line4c_medicareTax);
  money(v, `${P1}f1_28[0]`, `${P1}f1_29[0]`, f.line4d_addlMedicareWages);
  money(v, `${P1}f1_30[0]`, `${P1}f1_31[0]`, f.line4d_addlMedicareTax);
  money(v, `${P1}f1_32[0]`, `${P1}f1_33[0]`, f.line4e_total, true);
  money(v, `${P1}f1_34[0]`, `${P1}f1_35[0]`, f.line5_totalBeforeAdjustments, true);
  money(v, `${P1}f1_36[0]`, `${P1}f1_37[0]`, f.line6_adjustments);
  money(v, `${P1}f1_38[0]`, `${P1}f1_39[0]`, f.line7_totalAfterAdjustments, true);
  money(v, `${P1}f1_42[0]`, `${P1}f1_43[0]`, f.line9_totalAfterCredits, true);
  money(v, `${P1}f1_44[0]`, `${P1}f1_45[0]`, f.line10_deposits, true);
  money(v, `${P1}f1_46[0]`, `${P1}f1_47[0]`, f.line11_balanceDue);
  money(v, `${P1}f1_48[0]`, `${P1}f1_49[0]`, f.line12a_overpayment);
  if (f.line12a_overpayment) v[`${P1}c1_2[0]`] = true;

  v[`${P2}Name_ReadOrder[0].f1_3[0]`] = er.legalName;
  v[`${P2}EIN_Number[0].f1_1[0]`] = e1;
  v[`${P2}EIN_Number[0].f1_2[0]`] = e2;
  if (f.line9_totalAfterCredits < 2_500_00) {
    v[`${P2}c2_1[0]`] = true;
  } else {
    v[`${P2}c2_1[1]`] = true;
    const groups = ["FirstQuarter", "SecondQuarter", "ThirdQuarter", "FourthQuarter"];
    for (let m = 0; m < 12; m++) {
      const q = Math.floor(m / 3);
      const n = 1 + m * 2;
      money(v, `${P2}${groups[q]}[0].f2_${n}[0]`, `${P2}${groups[q]}[0].f2_${n + 1}[0]`, f.monthlyLiability[m], true);
    }
    money(v, `${P2}f2_25[0]`, `${P2}f2_26[0]`, f.monthlyLiability.reduce((a, b) => a + b, 0), true);
  }
  v[`${P2}c2_3[1]`] = true; // Part 4: no designee

  const pages = [0, 1];
  if (f.line11_balanceDue > 0) {
    v[`${P3}EIN_Number[0].f1_1[0]`] = e1;
    v[`${P3}EIN_Number[0].f1_2[0]`] = e2;
    money(v, `${P3}f3_1[0]`, `${P3}f3_2[0]`, f.line11_balanceDue);
    v[`${P3}f1_3[0]`] = er.legalName;
    v[`${P3}f3_3[0]`] = er.address.line1;
    v[`${P3}f3_4[0]`] = cityLine(er.address);
    pages.push(2);
  }
  return fillTemplate("f944", v, { pages, title: `Form 944 ${f.year} - ${er.legalName}` });
}

// ---- Form W-2 ----------------------------------------------------------------------------------

/** Field numbers of one W-2 on a copy page (top half). The bottom half is the same plus 44. */
const W2_FIELDS = {
  ssn: 1, ein: 2, employer: 3, control: 4, first: 5, last: 6, suffix: 7, address: 8,
  box1: 9, box2: 10, box3: 11, box4: 12, box5: 13, box6: 14, box7: 15, box8: 16, box9: 17, box10: 18, box11: 19,
  box12: [[20, 21], [22, 23], [24, 25], [26, 27]] as const,
  box14a: 28, box14b: [29, 30] as const,
  state: [[31, 32, 35, 37, 39, 41, 43], [33, 34, 36, 38, 40, 42, 44]] as const, // 15 st, 15 id, 16, 17, 18, 19, 20
};
/** Check boxes in box 13 (statutory, retirement, third-party sick pay), top half; bottom is +4. */
const W2_CHECKS = { statutory: 2, retirement: 3, sickPay: 4 };

/**
 * Copies handed out from one W-2: B (with the notice on its back), C, 2, 1 and D. Copy A is not
 * included: the online Copy A cannot be filed on paper, and White Oak files Copy A with the SSA
 * electronically (EFW2). Each page holds two forms; both get the same employee, so there is a
 * spare Copy 2 / Copy 1 for a second state or city.
 */
export const W2_PAGES = [3, 4, 5, 6, 7, 8, 2, 9];

function w2Values(w: W2, er: IrsEmployer, p: IrsPerson): Record<number, string> {
  const n = splitName(p.name);
  const byNumber: Record<number, string> = {
    [W2_FIELDS.ssn]: fmtSsn(p.ssn),
    [W2_FIELDS.ein]: fmtEin(er.ein),
    [W2_FIELDS.employer]: `${er.legalName}\n${er.address.line1}\n${cityLine(er.address)}`,
    [W2_FIELDS.first]: n.first,
    [W2_FIELDS.last]: n.last,
    [W2_FIELDS.suffix]: n.suffix,
    [W2_FIELDS.address]: `${p.address.line1}\n${cityLine(p.address)}`,
    [W2_FIELDS.box1]: amt(w.box1_wages),
    [W2_FIELDS.box2]: amt(w.box2_federalTax),
    [W2_FIELDS.box3]: amt(w.box3_ssWages),
    [W2_FIELDS.box4]: amt(w.box4_ssTax),
    [W2_FIELDS.box5]: amt(w.box5_medicareWages),
    [W2_FIELDS.box6]: amt(w.box6_medicareTax),
    [W2_FIELDS.box7]: amt(w.box7_ssTips),
    [W2_FIELDS.box10]: amt(w.box10_dependentCare),
    [W2_FIELDS.box14a]: Object.entries(w.box14).map(([k, c]) => `${k} ${amt(c)}`).join("\n"),
  };
  Object.entries(w.box12)
    .filter(([, c]) => c)
    .slice(0, 4)
    .forEach(([code, c], i) => {
      byNumber[W2_FIELDS.box12[i][0]] = code;
      byNumber[W2_FIELDS.box12[i][1]] = amt(c);
    });
  const rows: { st: string; id: string; s16: string; s17: string; s18: string; s19: string; s20: string }[] = [];
  w.states.forEach((s, i) => {
    const l = w.locals[i];
    rows.push({ st: s.state, id: s.stateId, s16: amt(s.stateWages), s17: amt(s.stateTax), s18: l ? amt(l.localWages) : "", s19: l ? amt(l.localTax) : "", s20: l?.locality ?? "" });
  });
  for (let i = w.states.length; i < w.locals.length; i++) {
    const l = w.locals[i];
    rows.push({ st: "", id: "", s16: "", s17: "", s18: amt(l.localWages), s19: amt(l.localTax), s20: l.locality });
  }
  rows.slice(0, 2).forEach((r, i) => {
    const f = W2_FIELDS.state[i];
    [r.st, r.id, r.s16, r.s17, r.s18, r.s19, r.s20].forEach((val, k) => (byNumber[f[k]] = val));
  });

  return byNumber;
}

export async function fillW2(w: W2, er: IrsEmployer, p: IrsPerson) {
  const byNumber = w2Values(w, er, p);
  const retirement = w.box13_retirementPlan;
  // Each copy page names its fields CopyX[0].CopyX_Top|Bottom[0]...f<copy>_<nn>[0]; the top half
  // uses the numbers in W2_FIELDS and the bottom half the same numbers plus 44.
  const names = await w2FieldNames();
  const v: FieldValues = {};
  for (const name of names) {
    const m = /\.(f|c)\d+_(\d+)\[0\]$/.exec(name);
    if (!m) continue;
    const num = Number(m[2]);
    const half = (m[1] === "f" ? num > 44 : num > 4) ? 1 : 0;
    if (m[1] === "f") {
      const local = num - half * 44;
      if (byNumber[local] !== undefined) v[name] = byNumber[local];
    } else if (retirement && num - half * 4 === W2_CHECKS.retirement) {
      v[name] = true;
    }
  }
  return fillTemplate("fw2", v, { pages: W2_PAGES, title: `Form W-2 ${w.year} - ${p.name}` });
}

let w2Names: string[] | null = null;
async function w2FieldNames() {
  // Copy A (page 1) is not handed out, so it is left blank.
  w2Names ??= (await templateFieldNames("fw2")).filter((n) => !n.includes("CopyA[0]"));
  return w2Names;
}

// ---- Form W-3 ----------------------------------------------------------------------------------

export async function fillW3(
  t: ReturnType<typeof w3Totals>,
  w2s: W2[],
  er: IrsEmployer,
  kindOfPayer: "941" | "944" = "941",
) {
  const P = "topmostSubform[0].Page1[0].";
  const B = `${P}Boxes1-14[0].`;
  const states = [...new Set(w2s.flatMap((w) => w.states.map((s) => s.state)))];
  const stateWages = w2s.flatMap((w) => w.states).reduce((s, x) => s + x.stateWages, 0);
  const stateTax = w2s.flatMap((w) => w.states).reduce((s, x) => s + x.stateTax, 0);
  const localWages = w2s.flatMap((w) => w.locals).reduce((s, x) => s + x.localWages, 0);
  const localTax = w2s.flatMap((w) => w.locals).reduce((s, x) => s + x.localTax, 0);
  // Box 12a: deferred compensation, the total of codes D, E, F, G, H, S, Y, AA, BB and EE.
  const deferred = w2s.reduce((s, w) => s + (w.box12.D ?? 0) + (w.box12.S ?? 0) + (w.box12.AA ?? 0), 0);
  const v: FieldValues = {
    [kindOfPayer === "944" ? `${P}bKind_ReadOrder[0].b944[0].c1_1[0]` : `${P}bKind_ReadOrder[0].b941[0].c1_1[0]`]: true,
    [`${P}bKindOfEmployer_ReadOrder[0].EmployerCheckboxes[0].None[0].c1_2[0]`]: true,
    [`${P}BoxesC-H[0].f1_02[0]`]: String(t.count),
    [`${P}BoxesC-H[0].f1_04[0]`]: fmtEin(er.ein),
    [`${P}BoxesC-H[0].f1_05[0]`]: er.legalName,
    [`${P}BoxesC-H[0].f1_06[0]`]: `${er.address.line1}\n${cityLine(er.address)}`,
    [`${B}f1_08[0]`]: amt(t.box1),
    [`${B}f1_09[0]`]: amt(t.box2),
    [`${B}f1_10[0]`]: amt(t.box3),
    [`${B}f1_11[0]`]: amt(t.box4),
    [`${B}f1_12[0]`]: amt(t.box5),
    [`${B}f1_13[0]`]: amt(t.box6),
    [`${B}f1_14[0]`]: amt(t.box7),
    [`${B}f1_17[0]`]: amt(t.box10),
    [`${B}Line12_ReadOrder[0].f1_19[0]`]: amt(deferred),
    // Box 15: one state gets its code and ID; more than one state is marked with an X.
    [`${P}f1_23[0]`]: states.length === 1 ? states[0] : states.length > 1 ? "X" : "",
    [`${P}f1_24[0]`]: states.length === 1 ? (w2s.flatMap((w) => w.states).find((s) => s.stateId)?.stateId ?? "") : "",
    [`${P}f1_25[0]`]: amt(stateWages),
    [`${P}f1_26[0]`]: amt(stateTax),
    [`${P}f1_27[0]`]: amt(localWages),
    [`${P}f1_28[0]`]: amt(localTax),
    [`${P}f1_30[0]`]: er.phone ?? "",
  };
  return fillTemplate("fw3", v, { pages: [1], title: `Form W-3 ${w2s[0]?.year ?? ""} - ${er.legalName}` });
}

// ---- Form 1099-NEC -----------------------------------------------------------------------------

/** Copies for one contractor: B (recipient) + its instructions, 1 (state), 2 (recipient's state return). */
export const NEC_PAGES = [3, 4, 2, 5];

export async function fill1099Nec(f: Form1099Nec, er: IrsEmployer) {
  const k = f.contractor;
  const byNumber: Record<number, string> = {
    1: String(f.year),
    2: er.legalName,
    3: er.address.line1,
    5: er.address.city,
    6: er.phone ?? "",
    7: er.address.state,
    9: er.address.zip,
    10: fmtEin(er.ein),
    11: k.tinType === "ein" ? fmtEin(k.tin) : fmtSsn(k.tin),
    12: k.name,
    13: k.address.line1,
    15: k.address.city,
    16: k.address.state,
    18: k.address.zip,
    20: amt(f.box1_nonemployeeComp),
    26: amt(f.box4_federalTaxWithheld),
    27: amt(f.box5_stateTaxWithheld),
    29: f.box6_statePayerNumber ? `${k.state ?? ""} ${f.box6_statePayerNumber}`.trim() : (k.state ?? ""),
    31: amt(f.box7_stateIncome),
  };
  const v: FieldValues = {};
  for (const name of await templateFieldNames("f1099nec")) {
    if (name.includes("CopyA[0]")) continue;
    const m = /\.f\d+_(\d+)\[0\]$/.exec(name);
    if (m && byNumber[Number(m[1])] !== undefined) v[name] = byNumber[Number(m[1])];
  }
  return fillTemplate("f1099nec", v, { pages: NEC_PAGES, title: `Form 1099-NEC ${f.year} - ${k.name}` });
}

// ---- Form 1096 ---------------------------------------------------------------------------------

export async function fill1096(t: Form1096, er: IrsEmployer) {
  const P = "topmostSubform[0].Page1[0].";
  const N = `${P}NameAddress_ReadOrder[0].`;
  const v: FieldValues = {
    [`${N}f1_1[0]`]: er.legalName,
    [`${N}f1_2[0]`]: er.address.line1,
    [`${N}f1_4[0]`]: er.address.city,
    [`${N}f1_5[0]`]: er.address.state,
    [`${N}f1_7[0]`]: er.address.zip,
    [`${N}f1_9[0]`]: er.phone ?? "",
    [`${P}f1_12[0]`]: fmtEin(er.ein),
    [`${P}f1_14[0]`]: String(t.box3_totalForms),
    [`${P}Box4_ReadOrder[0].f1_15[0]`]: amt(t.box4_federalTaxWithheld),
    [`${P}f1_16[0]`]: amt(t.box5_totalAmountReported) || "0.00",
    [`${P}F1099-NEC[0].c1_1[0]`]: true,
  };
  return fillTemplate("f1096", v, { pages: [1], title: `Form 1096 ${t.year} - ${er.legalName}` });
}

// ---- Form W-4 ----------------------------------------------------------------------------------

export interface W4Fill {
  form: FormW4_2026;
  employee: IrsPerson;
  employer?: IrsEmployer;
  firstDateOfEmployment?: string;
  /** Printed on the signature line when the employee signed a paper W-4 instead of in the portal. */
  paperOnFile?: string;
}

/** The employee's signed 2026 W-4 on the official form (page 1, plus the instructions pages). */
export async function fillW4({ form: w, employee: p, employer: er, firstDateOfEmployment, paperOnFile }: W4Fill) {
  const P = "topmostSubform[0].Page1[0].";
  const n = splitName(p.name);
  const step3a = w.qualifyingChildren * 2_200_00;
  const step3b = w.otherDependents * 500_00;
  const v: FieldValues = {
    [`${P}Step1a[0].f1_01[0]`]: n.first,
    [`${P}Step1a[0].f1_02[0]`]: [n.last, n.suffix].filter(Boolean).join(" "),
    [`${P}Step1a[0].f1_03[0]`]: p.address.line1,
    [`${P}Step1a[0].f1_04[0]`]: cityLine(p.address),
    [`${P}f1_05[0]`]: fmtSsn(p.ssn),
    [`${P}c1_1[${w.filingStatus === "single_or_mfs" ? 0 : w.filingStatus === "mfj_or_qss" ? 1 : 2}]`]: true,
    [`${P}c1_2[0]`]: w.multipleJobsCheckbox,
    [`${P}Step3_ReadOrder[0].f1_06[0]`]: wholeDollars(step3a),
    [`${P}Step3_ReadOrder[0].f1_07[0]`]: wholeDollars(step3b),
    [`${P}f1_08[0]`]: wholeDollars(step3a + step3b + w.otherCredits),
    [`${P}f1_09[0]`]: wholeDollars(w.otherIncome),
    [`${P}f1_10[0]`]: wholeDollars(w.deductions),
    [`${P}f1_11[0]`]: wholeDollars(w.extraWithholding),
    [`${P}c1_3[0]`]: w.exempt,
  };
  if (er) {
    v[`${P}f1_12[0]`] = `${er.legalName}, ${er.address.line1}, ${cityLine(er.address)}`;
    v[`${P}f1_13[0]`] = firstDateOfEmployment ?? "";
    v[`${P}f1_14[0]`] = fmtEin(er.ein);
  }
  const signed = w.signature.signedAt ? w.signature.signedAt.slice(0, 10) : "";
  return fillTemplate("fw4", v, {
    pages: [0],
    title: `Form W-4 2026 - ${p.name}`,
    overlays: w.signature.name
      ? [
          { page: 0, x: 104, y: 93, text: `/s/ ${w.signature.name} (signed electronically)`, size: 9 },
          { page: 0, x: 462, y: 93, text: signed, size: 9 },
        ]
      : paperOnFile
        ? [{ page: 0, x: 104, y: 93, text: paperOnFile, size: 8 }]
        : [],
  });
}
