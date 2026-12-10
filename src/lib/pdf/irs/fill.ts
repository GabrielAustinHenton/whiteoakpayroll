import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFCheckBox, PDFDocument, PDFName, PDFRadioGroup, PDFTextField, StandardFonts } from "pdf-lib";

/**
 * Fills the official IRS fill-in PDFs (the same files irs.gov publishes) field by field.
 *
 * The templates in ./templates are untouched copies of the IRS files; see ./templates/README.md for
 * the edition of each and where it came from. IRS fill-in PDFs carry both an XFA form and a normal
 * AcroForm; we drop the XFA so every viewer shows the AcroForm values we set, then flatten so the
 * archived copy cannot change after it is generated.
 */

export type Template = "f941" | "f944" | "fw2" | "fw3" | "f1099nec" | "f1096" | "fw4";

export const TEMPLATE_FILES: Record<Template, { file: string; edition: string }> = {
  f941: { file: "f941-2026q.pdf", edition: "Form 941 (Rev. March 2026), for 2026 quarters" },
  f944: { file: "f944-2026.pdf", edition: "Form 944 for 2026" },
  fw2: { file: "fw2-2026.pdf", edition: "Form W-2 for 2026" },
  fw3: { file: "fw3-2026.pdf", edition: "Form W-3 for 2026" },
  f1099nec: { file: "f1099nec-rev12-2026.pdf", edition: "Form 1099-NEC (Rev. December 2026)" },
  f1096: { file: "f1096-2026.pdf", edition: "Form 1096 for 2026" },
  fw4: { file: "fw4-2026.pdf", edition: "Form W-4 for 2026" },
};

/** Tax years each template is right for. Outside these, callers fall back to the drawn copy. */
export const TEMPLATE_YEARS: Record<Template, number[]> = {
  f941: [2026],
  f944: [2026],
  fw2: [2026],
  fw3: [2026],
  f1099nec: [2026, 2027],
  f1096: [2026],
  fw4: [2026],
};

export function hasTemplate(t: Template, year: number): boolean {
  return TEMPLATE_YEARS[t].includes(year);
}

export const TEMPLATE_DIR = path.join(process.cwd(), "src", "lib", "pdf", "irs", "templates");

const cache = new Map<Template, Uint8Array>();
async function templateBytes(t: Template): Promise<Uint8Array> {
  let b = cache.get(t);
  if (!b) {
    b = new Uint8Array(await readFile(path.join(TEMPLATE_DIR, TEMPLATE_FILES[t].file)));
    cache.set(t, b);
  }
  return b;
}

/** Field values: text for text fields, true to tick a check box (or the option name for a radio group). */
export type FieldValues = Record<string, string | boolean | undefined | null>;

export interface FillOptions {
  /** Pages to keep, in order (0-based, repeats allowed). Default: every page. */
  pages?: number[];
  title?: string;
  /** Text drawn onto a page where the form has no field (e.g. the W-4 e-signature). */
  overlays?: { page: number; x: number; y: number; text: string; size?: number }[];
}

/** Fill a template. Throws if a field name is not on the form, so a mapping mistake is caught by tests. */
export async function fillTemplate(t: Template, values: FieldValues, opts: FillOptions = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await templateBytes(t));
  const form = doc.getForm();
  form.acroForm.dict.delete(PDFName.of("XFA"));
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const [name, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    const field = form.getField(name);
    if (field instanceof PDFTextField) {
      let s = String(v);
      if (!field.isMultiline()) s = s.replace(/\s*\n\s*/g, ", ");
      const max = field.getMaxLength();
      if (max !== undefined && s.length > max) s = s.slice(0, max);
      field.setText(s);
    } else if (field instanceof PDFCheckBox) {
      field.check();
    } else if (field instanceof PDFRadioGroup) {
      field.select(typeof v === "string" ? v : field.getOptions()[0]);
    } else {
      throw new Error(`${t}: field ${name} is not a text field or check box`);
    }
  }
  form.updateFieldAppearances(font);
  form.flatten();

  for (const o of opts.overlays ?? []) {
    doc.getPage(o.page).drawText(o.text, { x: o.x, y: o.y, size: o.size ?? 9, font });
  }

  let out = doc;
  if (opts.pages) {
    out = await PDFDocument.create();
    const copied = await out.copyPages(doc, opts.pages);
    copied.forEach((p) => out.addPage(p));
  }
  out.setTitle(opts.title ?? TEMPLATE_FILES[t].edition);
  out.setCreator("White Oak Payroll");
  out.setProducer("White Oak Payroll (official IRS fill-in form)");
  return out.save();
}

/** Every field name on a template (for tests and for mapping new editions). */
export async function templateFieldNames(t: Template): Promise<string[]> {
  const doc = await PDFDocument.load(await templateBytes(t));
  return doc.getForm().getFields().map((f) => f.getName());
}

// ---- formatting helpers -------------------------------------------------------------------------

/** "1234567.89" style amount for single-box money fields (W-2, W-3, 1099, 1096). No $ or commas. */
export const amt = (cents: number | undefined): string => (cents ? (cents / 100).toFixed(2) : "");

/** Dollars and cents for forms that split them (941, 944, W-4 worksheets): ["12,345", "67"]. */
export function split(cents: number | undefined, showZero = false): [string, string] {
  if (!cents && !showZero) return ["", ""];
  const c = Math.round(cents ?? 0);
  const neg = c < 0;
  const abs = Math.abs(c);
  const dollars = Math.floor(abs / 100).toLocaleString("en-US");
  return [`${neg ? "-" : ""}${dollars}`, String(abs % 100).padStart(2, "0")];
}

/** Whole dollars for the W-4 (the form asks for whole-dollar amounts). */
export const wholeDollars = (cents: number): string => (cents ? Math.round(cents / 100).toLocaleString("en-US") : "");

export function einParts(ein: string): [string, string] {
  const d = ein.replace(/\D/g, "");
  return [d.slice(0, 2), d.slice(2, 9)];
}

export const fmtEin = (ein: string) => {
  const [a, b] = einParts(ein);
  return `${a}-${b}`;
};

export const fmtSsn = (ssn: string) => {
  const d = ssn.replace(/\D/g, "");
  return d.length === 9 ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : ssn;
};
