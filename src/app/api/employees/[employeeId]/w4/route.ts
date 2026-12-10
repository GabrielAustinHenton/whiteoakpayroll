import { db } from "@/lib/db";
import { canUse, companyMode, currentUser, roleIn } from "@/lib/auth/session";
import { revealSsn } from "@/lib/security/field-crypto";
import { fillW4 } from "@/lib/pdf/irs/forms";
import type { FormW4_2026 } from "@/lib/onboarding/w4";

/**
 * The employee's current Form W-4 on the official 2026 IRS form, for the employer's records.
 * People managers see any employee's; an employee sees only their own.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ employeeId: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  const { employeeId } = await params;
  const e = await db.employee.findUnique({ where: { id: employeeId }, include: { company: true } });
  if (!e) return new Response("Not found", { status: 404 });
  const ok = e.userId === user.id || canUse(roleIn(user, e.companyId), "people", await companyMode(e.companyId));
  if (!ok) return new Response("Not found", { status: 404 });
  const cert = await db.w4Certificate.findFirst({ where: { employeeId, supersededAt: null }, orderBy: { createdAt: "desc" } });
  if (!cert) return new Response("No Form W-4 on file for this employee yet.", { status: 404 });
  if (cert.formYear !== 2026) return new Response(`This W-4 is the ${cert.formYear} form; only the 2026 form can be printed.`, { status: 404 });

  const data = cert.data as unknown as Omit<FormW4_2026, "signature">;
  const signedAt = (cert.signedAt ?? cert.createdAt).toISOString();
  const pdf = await fillW4({
    form: {
      ...data,
      // Signed in the portal: the typed name is the e-signature. Entered from paper: the signed paper form is kept by the employer.
      signature: cert.signedName ? { name: cert.signedName, signedAt } : { name: "", signedAt: "" },
    },
    paperOnFile: !cert.signedName ? `Signed paper Form W-4 on file with employer; entered ${signedAt.slice(0, 10)}` : undefined,
    employee: { name: `${e.firstName} ${e.lastName}`, ssn: revealSsn(e), address: { line1: e.addressLine1, city: e.city, state: e.state, zip: e.zip } },
    employer: { legalName: e.company.legalName, ein: e.company.ein, address: { line1: e.company.addressLine1, city: e.company.city, state: e.company.state, zip: e.company.zip } },
    firstDateOfEmployment: e.hireDate.toISOString().slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$2/$3/$1"),
  });
  const name = `W-4-2026-${`${e.firstName}_${e.lastName}`.replace(/[^A-Za-z0-9]+/g, "_")}.pdf`;
  return new Response(Buffer.from(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${name}"`, "cache-control": "private, no-store" } });
}
