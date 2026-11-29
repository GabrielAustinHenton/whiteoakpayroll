import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { prettyDate } from "@/components/ui";
import { LEAD_KIND_LABEL, demandByState, type LeadKindKey } from "@/lib/growth/leads";
import { CURRENT_METHODS, US_STATES, type CurrentMethod } from "@/lib/growth/scorecard";

export const metadata = { title: "Leads · White Oak admin" };
export const dynamic = "force-dynamic";

const KINDS = Object.keys(LEAD_KIND_LABEL) as LeadKindKey[];

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const kind = KINDS.includes(sp.kind as LeadKindKey) ? (sp.kind as LeadKindKey) : undefined;
  const [counts, waitlist, scores, leads] = await Promise.all([
    db.lead.groupBy({ by: ["kind"], _count: true }),
    db.lead.findMany({ where: { kind: "STATE_WAITLIST" }, select: { state: true, employees: true } }),
    db.lead.aggregate({ where: { kind: "SCORECARD" }, _avg: { score: true } }),
    db.lead.findMany({ where: kind ? { kind } : {}, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  const count = (k: LeadKindKey) => counts.find((c) => c.kind === k)?._count ?? 0;
  const demand = demandByState(waitlist);
  const optedIn = leads.filter((l) => l.newsOptIn).length;

  return (
    <>
      <p className="small"><a href="/admin">← Admin</a></p>
      <h1>Leads</h1>
      <div className="stats">
        <div className="stat"><span className="small muted">Scorecards taken</span><b>{count("SCORECARD")}</b><span className="small muted">average score {scores._avg.score != null ? Math.round(scores._avg.score) : "—"}</span></div>
        <div className="stat"><span className="small muted">State waitlist</span><b>{count("STATE_WAITLIST")}</b><span className="small muted">{demand.length} {demand.length === 1 ? "state" : "states"}</span></div>
        <div className="stat"><span className="small muted">Bureau partners asking</span><b>{count("BUREAU_PARTNER")}</b><span className="small muted">$200/mo each</span></div>
      </div>

      {demand.length > 0 && (
        <>
          <h2>Which state to open next</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>State</th><th className="num">On waitlist</th><th className="num">People they pay</th></tr></thead>
              <tbody>{demand.slice(0, 10).map((d) => <tr key={d.state}><td>{d.name}</td><td className="num">{d.leads}</td><td className="num">{d.people}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}

      <h2>{kind ? LEAD_KIND_LABEL[kind] : "All leads"}</h2>
      <p className="small">
        <a href="/admin/leads">All</a>{KINDS.map((k) => <span key={k}> · <a href={`/admin/leads?kind=${k}`}>{LEAD_KIND_LABEL[k]}</a></span>)}
      </p>
      <p className="small muted">{optedIn} of {leads.length} shown agreed to news emails. Only email the others about what they asked for.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>When</th><th>Type</th><th>Who</th><th>State</th><th className="num">People</th><th>Pays today with</th><th className="num">Score</th><th>News</th><th>Note</th></tr></thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id}>
                <td>{prettyDate(l.createdAt)}</td>
                <td>{LEAD_KIND_LABEL[l.kind]}</td>
                <td className="small">{l.name}{l.businessName ? `, ${l.businessName}` : ""}<br /><a href={`mailto:${l.email}`}>{l.email}</a></td>
                <td>{US_STATES[l.state] ? l.state : "—"}</td>
                <td className="num">{l.kind === "BUREAU_PARTNER" ? (l.clientCount != null ? `${l.clientCount} clients` : "—") : (l.employees ?? "—")}</td>
                <td className="small">{l.currentMethod ? CURRENT_METHODS[l.currentMethod as CurrentMethod] ?? l.currentMethod : "—"}</td>
                <td className="num">{l.score != null ? (l.kind === "SCORECARD" ? <a href={`/scorecard/results/${l.id}`}>{l.score}</a> : l.score) : "—"}</td>
                <td>{l.newsOptIn ? "Yes" : "No"}</td>
                <td className="small">{l.note}</td>
              </tr>
            ))}
            {!leads.length && <tr><td colSpan={9} className="muted">No leads yet. Share whiteoakpayroll.com/scorecard to get the first ones.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
