import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { LeadInput } from "./leads";

/**
 * Saves a lead, one row per kind and email. A repeat visit updates the details and the latest score,
 * but never turns news back on for someone who unsubscribed unless they tick the box again.
 */
export async function saveLead(lead: LeadInput, extra: { score?: number; answers?: Prisma.InputJsonValue } = {}) {
  const data = {
    name: lead.name,
    businessName: lead.businessName,
    state: lead.state,
    employees: lead.employees,
    clientCount: lead.clientCount,
    currentMethod: lead.currentMethod,
    note: lead.note,
    ...(extra.score !== undefined ? { score: extra.score } : {}),
    ...(extra.answers !== undefined ? { answers: extra.answers } : {}),
  };
  return db.lead.upsert({
    where: { kind_email: { kind: lead.kind, email: lead.email } },
    create: { kind: lead.kind, email: lead.email, ...data, newsOptIn: lead.newsOptIn, unsubscribeToken: randomBytes(18).toString("base64url") },
    update: { ...data, ...(lead.newsOptIn ? { newsOptIn: true, unsubscribedAt: null } : {}) },
  });
}
