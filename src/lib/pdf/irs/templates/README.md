# Official IRS fill-in forms

Unmodified copies of the fill-in PDFs on irs.gov, downloaded 2026-12-10. `src/lib/pdf/irs/forms.ts`
fills them field by field; `tests/irs-forms.test.ts` checks each file is the edition below.

| File | Edition | Used for | Source | SHA-256 (first 16) |
|---|---|---|---|---|
| f941-2026q.pdf | Form 941 (Rev. March 2026) | 2026 quarters | irs.gov/pub/irs-pdf/f941.pdf | `38a3d8cf7a455101` |
| f944-2026.pdf | 2026 Form 944 | annual filers, tax year 2026 | irs.gov/pub/irs-pdf/f944.pdf | `d29962bf9b6078c7` |
| fw2-2026.pdf | 2026 Form W-2 | tax year 2026 (handed out Jan 2027) | irs.gov/pub/irs-pdf/fw2.pdf | `61eca7c81f16d396` |
| fw3-2026.pdf | 2026 Form W-3 | tax year 2026 | irs.gov/pub/irs-prior/fw3--2026.pdf | `2df15f40431bd528` |
| f1099nec-rev12-2026.pdf | Form 1099-NEC (Rev. December 2026) | tax year 2026 on | irs.gov/pub/irs-pdf/f1099nec.pdf | `68a8f00078be6dd6` |
| f1096-2026.pdf | 2026 Form 1096 | tax year 2026 | irs.gov/pub/irs-pdf/f1096.pdf | `37d8496f2b833415` |
| fw4-2026.pdf | 2026 Form W-4 | employee certificates signed in 2026 | irs.gov/pub/irs-pdf/fw4.pdf | `92444d8856ce55d9` |

Joe Moreira's copies (2026-12-10) of the 941, W-2 and W-4 are byte-for-byte these files. His other
four were the wrong year for 2026 filings and are not used:

- Form 944 **for 2024** (replaced by the 2026 Form 944).
- Form 1096 **for 2025** (replaced by the 2026 Form 1096).
- Form 1099-NEC **Rev. January 2022** (replaced by Rev. December 2026, which adds boxes 1b cash
  tips, 1c TTOC and 1d overtime compensation).
- Form W-3 **for 2027** (that is next year's transmittal, for W-2s filed in January 2028).

## What prints and what is filed

- Copy A of the W-2, W-3, 1099-NEC and the 1096 printed from irs.gov is **not scannable**: the IRS and
  SSA do not accept it on paper. Copy A goes in electronically (SSA EFW2 / IRIS). The filled W-3 and
  1096 are kept as the employer's record (Connecticut auditors ask for the 1096).
- The W-2 PDF per employee has Copies B, C, 2, 1 and D (two forms per page, both filled). The 1099-NEC
  PDF per contractor has Copies B, 1 and 2.
- The 941 and 944 are complete returns and may be signed and mailed if not e-filed. The 941-V / 944-V
  voucher page is included when a balance is due.

## A new tax year

1. Download the new editions, add them here, and add the year to `TEMPLATE_YEARS` in `../fill.ts`.
2. List field names: `npx tsx -e "import('./src/lib/pdf/irs/fill').then(m=>m.templateFieldNames('fw2')).then(console.log)"`.
3. If the IRS renumbered fields, update the maps in `../forms.ts`; `fillTemplate` throws on a field
   that is not on the form, so `npm test` catches a stale map.
