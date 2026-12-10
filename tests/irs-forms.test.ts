import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { computePaycheck, toPaycheckRecord, type EmployeeTaxProfile } from "@/lib/app/engine";
import { quarterForms, yearForms, type FilingInput } from "@/lib/app/filing-docs";
import { addDays, form944 } from "@/lib/filings";
import { TEMPLATE_FILES, hasTemplate, split, templateFieldNames, type Template } from "@/lib/pdf/irs/fill";
import { fillW4 } from "@/lib/pdf/irs/forms";

const ben: EmployeeTaxProfile = {
  id: "e1",
  workState: "OR",
  payBasis: "SALARIED",
  payRateCents: 6_800_000,
  w4FilingStatus: "single",
  w4MultipleJobs: false,
  w4DependentsCents: 0,
  w4OtherIncomeCents: 0,
  w4DeductionsCents: 0,
  w4ExtraCents: 0,
  w4Exempt: false,
  stateW4: { filingStatus: "single", allowances: 1 },
  retirementPretaxRate: 0.04,
  healthPremiumCents: 0,
};

/** A full year of bi-weekly checks for one Oregon employee. */
function year2026() {
  const prior: ReturnType<typeof computePaycheck>[] = [];
  const records = [];
  let payday = "2026-01-09";
  for (let i = 0; i < 26; i++) {
    const d = computePaycheck(ben, { frequency: "BIWEEKLY", hours: null, bonus: 0, company: { suiRate: 0.024 }, employerSize: 1, prior, advances: [] });
    prior.push(d);
    records.push(toPaycheckRecord({ employeeId: "e1", detail: d }, { payday: new Date(payday), periodStart: new Date(addDays(payday, -18)), periodEnd: new Date(addDays(payday, -5)) }));
    payday = addDays(payday, 14);
  }
  return records;
}

const input: FilingInput = {
  company: { legalName: "Good PDX LLC", tradeName: "Good PDX", ein: "00-1234567", address: { line1: "1200 SE Hawthorne Blvd", city: "Portland", state: "OR", zip: "97214" }, stateIds: { OR: "1234567-8" }, uiIds: {} },
  records: year2026(),
  employees: [{ id: "e1", name: "Ben Cho", ssn: "000-22-2222", address: { line1: "2 Elm", city: "Portland", state: "OR", zip: "97202" } }],
  contractors: [{ id: "k1", name: "Cam Rivera", ssn: "000-33-3333", tinType: "ssn", workState: "OR", address: { line1: "77 Oak", city: "Portland", state: "OR", zip: "97211" } }],
  contractorPayments: [{ contractorId: "k1", paidOn: "2026-06-05", amount: 1_250_000, backupWithholding: 0 }],
};

const pages = async (b: Uint8Array) => (await PDFDocument.load(b)).getPageCount();

describe("official IRS templates", () => {
  it("are the editions for tax year 2026 (not the outdated copies)", async () => {
    const titles: Record<Template, RegExp> = {
      f941: /Form 941 \(Rev\. March 2026\)/,
      f944: /2026 Form 944/,
      fw2: /2026 Form W-2/,
      fw3: /2026 Form W-3/,
      f1099nec: /1099-NEC \(Rev\. December 2026\)/,
      f1096: /2026 Form 1096/,
      fw4: /2026 Form W-4/,
    };
    for (const t of Object.keys(TEMPLATE_FILES) as Template[]) {
      const { readFile } = await import("node:fs/promises");
      const { TEMPLATE_DIR } = await import("@/lib/pdf/irs/fill");
      const doc = await PDFDocument.load(await readFile(`${TEMPLATE_DIR}/${TEMPLATE_FILES[t].file}`), { updateMetadata: false });
      expect(doc.getTitle(), t).toMatch(titles[t]);
      expect((await templateFieldNames(t)).length, t).toBeGreaterThan(30);
    }
  });

  it("only claims a template for the years it is right for", () => {
    expect(hasTemplate("f941", 2026)).toBe(true);
    expect(hasTemplate("f941", 2027)).toBe(false);
    expect(hasTemplate("fw2", 2025)).toBe(false);
  });

  it("splits dollars and cents the way the 941 boxes want them", () => {
    expect(split(1_234_567)).toEqual(["12,345", "67"]);
    expect(split(-2)).toEqual(["-0", "02"]);
    expect(split(0)).toEqual(["", ""]);
    expect(split(0, true)).toEqual(["0", "00"]);
  });
});

describe("filled official forms from pay data", () => {
  it("fills the 941 for each quarter (2 pages, plus the 941-V voucher when tax is due)", async () => {
    const f = quarterForms(input, 2026, 2).find((x) => x.form === "941")!;
    expect(f.official).toBeDefined();
    expect(await pages(await f.official!())).toBe(2); // deposits equal liability, nothing due
  });

  it("fills every year-end form on the official PDF", async () => {
    const forms = yearForms(input, 2026);
    expect(forms.map((f) => f.form)).toEqual(["940", "W-2", "W-3", "1099-NEC", "1096"]);
    const counts = Object.fromEntries(await Promise.all(forms.filter((f) => f.official).map(async (f) => [f.form, await pages(await f.official!())])));
    // W-2: Copies B, C, 2, 1, D with the employee notices. 1099-NEC: Copies B, 1, 2 with instructions.
    expect(counts).toEqual({ "W-2": 8, "W-3": 1, "1099-NEC": 4, "1096": 1 });
    // 940 has no template yet: it stays White Oak's drawn copy.
    expect(forms.find((f) => f.form === "940")!.official).toBeUndefined();
  });

  it("annual 944 filers get a 944 at year end and no quarterly 941", async () => {
    const annual: FilingInput = { ...input, company: { ...input.company, federalReturn: "944" } };
    expect(quarterForms(annual, 2026, 2).map((f) => f.form)).not.toContain("941");
    const y = yearForms(annual, 2026);
    expect(y.map((f) => f.form)).toEqual(["940", "944", "W-2", "W-3", "1099-NEC", "1096"]);
    expect(await pages(await y.find((f) => f.form === "944")!.official!())).toBe(2);
  });

  it("944 monthly liabilities add up to line 9 and match four 941s", () => {
    const a = form944(input.records, 2026, 0);
    expect(a.monthlyLiability.reduce((s, x) => s + x, 0)).toBe(a.line9_totalAfterCredits);
    const quarters = ([1, 2, 3, 4] as const).map((q) => quarterForms(input, 2026, q).find((f) => f.form === "941")!.data as { line2_wages: number; line3_incomeTaxWithheld: number });
    expect(a.line1_wages).toBe(quarters.reduce((s, q) => s + q.line2_wages, 0));
    expect(a.line2_incomeTaxWithheld).toBe(quarters.reduce((s, q) => s + q.line3_incomeTaxWithheld, 0));
    expect(a.line11_balanceDue).toBe(a.line9_totalAfterCredits);
  });

  it("prints the employee's W-4 with their e-signature", async () => {
    const pdf = await fillW4({
      form: { filingStatus: "mfj_or_qss", multipleJobsCheckbox: true, qualifyingChildren: 1, otherDependents: 0, otherCredits: 0, otherIncome: 0, deductions: 0, extraWithholding: 0, exempt: false, signature: { name: "Ben Cho", signedAt: "2026-02-01T00:00:00Z" } },
      employee: input.employees[0],
    });
    expect(await pages(pdf)).toBe(1);
  });
});
