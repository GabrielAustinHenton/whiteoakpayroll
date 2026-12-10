"use server";

import { redirect } from "next/navigation";
import { isBot, parseLead, type LeadKindKey } from "@/lib/growth/leads";
import { readAnswers, scoreAnswers } from "@/lib/growth/scorecard";
import { saveLead } from "@/lib/growth/lead-store";
import { appUrl, buttonEmail, sendEmail } from "@/lib/email";

const back = (path: string, error: string) => redirect(`${path}?error=${encodeURIComponent(error)}`);

/** Scores the Payroll Readiness Scorecard, saves the taker and shows their results. */
export async function submitScorecard(form: FormData) {
  const get = (k: string) => form.get(k);
  if (isBot(get)) redirect("/scorecard");
  const parsed = parseLead("SCORECARD", get);
  if ("error" in parsed) back("/scorecard", parsed.error);
  const { lead } = parsed as Exclude<typeof parsed, { error: string }>;
  const answers = readAnswers(get);
  const result = scoreAnswers(answers);
  const saved = await saveLead(lead, { score: result.score, answers });
  const url = `${appUrl()}/scorecard/results/${saved.id}`;
  // The taker asked for their results, so this is a transactional email, not marketing.
  await sendEmail(
    buttonEmail({
      to: lead.email,
      subject: `Your payroll readiness score: ${result.score} of 100`,
      lines: [`Hi ${lead.name},`, result.headline, `You have ${result.fixes.length} ${result.fixes.length === 1 ? "thing" : "things"} worth fixing. Your results page lists them, most expensive first.`],
      button: "See my results",
      url,
    }),
  );
  redirect(`/scorecard/results/${saved.id}`);
}

async function joinList(kind: LeadKindKey, path: string, okMessage: string, form: FormData) {
  const get = (k: string) => form.get(k);
  if (isBot(get)) redirect(path);
  const parsed = parseLead(kind, get);
  if ("error" in parsed) back(path, parsed.error);
  await saveLead((parsed as Exclude<typeof parsed, { error: string }>).lead);
  redirect(`${path}?ok=${encodeURIComponent(okMessage)}`);
}

export async function joinStateWaitlist(form: FormData) {
  await joinList("STATE_WAITLIST", "/waitlist", "You are on the list. We will email you once, when White Oak opens in your state.", form);
}

export async function applyAsPartner(form: FormData) {
  await joinList("BUREAU_PARTNER", "/partners", "Thanks. Gabriel will email you within two business days to set up your bureau.", form);
}
