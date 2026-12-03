// Deterministic rule-based planner: same context in, same plan out. Needs no credentials, network or paid service. Uses the same
// ModelPlan contract as the AI provider and passes through the same validator. Never labeled or described as AI-generated.
import type { ContextRecord, ModelPlan, Observation, PlannerContext, Priority, Recommendation } from "./types";

const money = (n: unknown) => Number(n ?? 0);
const first = <T>(xs: T[], n: number) => xs.slice(0, n);

export function ruleBasedPlan(ctx: PlannerContext): ModelPlan {
  const by = (k: ContextRecord["kind"]) => ctx.records.filter((r) => r.kind === k);
  const alerts = by("alert");
  const shelters = by("shelter");
  const needs = by("need").filter((n) => n.verification === "verified");
  const agg = (prefix: string, status: string) => ctx.records.find((r) => r.ref === `agg:${prefix}:${status}`);
  const count = (r?: ContextRecord) => money(r?.facts?.count);
  const incident = ctx.records.find((r) => r.kind === "incident");
  let n = 0;
  const rec = (
    title: string,
    description: string,
    rationale: string,
    priority: Priority,
    evidence: string[],
    extra: Partial<Recommendation> = {},
  ): Recommendation => ({
    id: `R${++n}`,
    title: title.slice(0, 80),
    description: description.slice(0, 280),
    rationale: rationale.slice(0, 280),
    priority,
    evidence,
    preconditions: [],
    humanAuthorizationRequired: false,
    ...extra,
  });

  const limitations = [
    "Rule-based guidance from the records shown. It is not a flood forecast.",
    "Records marked simulated are scenario data.",
  ];
  const observations: Observation[] = [];
  const immediate: Recommendation[] = [];
  const next: Recommendation[] = [];
  const missing: string[] = [];

  if (!incident && ctx.records.length === 0) {
    return {
      situationSummary: "There is not enough recorded information to describe the situation or suggest actions.",
      keyObservations: [],
      immediateActions: [],
      nextSteps: [],
      missingInformation: ["No active incident or supporting records are available."],
      uncertainty: { level: "high", notes: ["Reliable recommendations are limited without records."] },
      limitations: [...limitations, "Follow official emergency guidance from local authorities."],
    };
  }

  for (const a of first(alerts, 3)) observations.push({ text: `Official alert: ${a.title}.`, evidence: [a.ref], status: "observed_fact" });
  for (const s of first(shelters, 3))
    observations.push({
      text: `${s.title}: ${s.summary}`,
      evidence: [s.ref],
      status: s.verification === "verified" ? "observed_fact" : "unverified",
    });
  for (const r of ctx.records.filter((x) => x.ref.startsWith("agg:requests:")).slice(0, 2))
    observations.push({ text: r.summary, evidence: [r.ref], status: r.verification === "verified" ? "observed_fact" : "unverified" });

  const staleShelters = shelters.filter((s) => !s.fresh);
  const role = ctx.role;

  if (role === "citizen") {
    for (const a of first(alerts, 2))
      immediate.push(
        rec(
          `Follow the official alert: ${a.title}`.slice(0, 80),
          "Read the full alert and follow its instructions. Official instructions take priority over this tool.",
          "A published, verified official alert exists for this incident.",
          "high",
          [a.ref],
          { suggestedActor: "citizen" },
        ),
      );
    for (const s of first(
      shelters.filter((x) => x.verification === "verified"),
      2,
    ))
      immediate.push(
        rec(
          `Check ${s.title} before travelling`,
          `Last record: ${s.facts?.used} of ${s.facts?.capacity} places used. Confirm current conditions with local officials before you go.`,
          s.fresh
            ? "A verified shelter record with a recent update exists."
            : "The shelter record is out of date, so it must be confirmed.",
          "medium",
          [s.ref],
          { suggestedActor: "citizen", preconditions: ["Confirm with local officials"] },
        ),
      );
    const own = ctx.records.filter((r) => r.ref.startsWith("agg:requests:"));
    if (own.length)
      next.push(
        rec(
          "Track your help request",
          "Your request is reviewed by authorized staff. Review does not guarantee rescue or a response time.",
          "You have submitted help requests that are still being processed.",
          "medium",
          [own[0].ref],
          { suggestedActor: "citizen" },
        ),
      );
    else if (incident)
      next.push(
        rec(
          "Ask for help if you need it",
          "If you need assistance, submit a help request in this portal. Staff review requests; this does not guarantee rescue.",
          "An incident is active and requests are handled by authorized staff.",
          "low",
          [incident.ref],
          { suggestedActor: "citizen" },
        ),
      );
    if (staleShelters.length)
      next.push(
        rec(
          "Confirm shelter information",
          "Some shelter updates are out of date. Confirm current availability with local officials.",
          "Stale shelter records cannot be relied on.",
          "medium",
          [staleShelters[0].ref],
          { suggestedActor: "citizen" },
        ),
      );
  } else if (role === "government") {
    const pending = count(agg("requests", "received")) + count(agg("requests", "under_review"));
    const pendRef = agg("requests", "received") ?? agg("requests", "under_review");
    if (pending > 0 && pendRef)
      immediate.push(
        rec(
          `Review ${pending} unverified help request(s)`,
          "Unverified reports are not facts. Authorized staff should review, verify, reject or ask for clarification.",
          "Requests are waiting for a human verification decision.",
          "high",
          [pendRef.ref],
          { suggestedActor: "government", humanAuthorizationRequired: true },
        ),
      );
    const verified = agg("requests", "verified");
    if (count(verified) > 0 && verified)
      immediate.push(
        rec(
          `Consider assigning ${count(verified)} verified request(s)`,
          "Verified requests have no response team yet. A coordinator decides whether and to whom to assign.",
          "Verification is not a dispatch; assignment needs a human decision.",
          "high",
          [verified.ref],
          { suggestedActor: "government", humanAuthorizationRequired: true, preconditions: ["Check team availability"] },
        ),
      );
    for (const s of first(
      shelters.filter((x) => x.verification === "unverified"),
      2,
    ))
      immediate.push(
        rec(
          `Consider verifying ${s.title}`,
          "The shelter is not verified, so the public cannot see it.",
          "Unverified shelter records are hidden from citizens.",
          "medium",
          [s.ref],
          { suggestedActor: "government", humanAuthorizationRequired: true },
        ),
      );
    if (staleShelters.length)
      next.push(
        rec(
          "Request shelter occupancy updates",
          `${staleShelters.length} shelter record(s) are out of date.`,
          "Outdated records should not be presented as current availability.",
          "medium",
          [staleShelters[0].ref],
          { suggestedActor: "government", humanAuthorizationRequired: true },
        ),
      );
    const proposed = agg("assignments", "proposed");
    if (count(proposed) > 0 && proposed)
      next.push(
        rec(
          `Follow up ${count(proposed)} proposed assignment(s)`,
          "Assignments are waiting for the response team to accept or decline.",
          "Unanswered assignments delay the response.",
          "medium",
          [proposed.ref],
          { suggestedActor: "government", humanAuthorizationRequired: true },
        ),
      );
    for (const nd of first(
      needs.filter((x) => money(x.facts?.unpledged) > 0),
      2,
    ))
      next.push(
        rec(
          `Needs still unpledged: ${nd.title}`.slice(0, 80),
          `${nd.facts?.unpledged} ${nd.facts?.unit ?? ""} are not yet pledged. Pledged is a commitment, not a delivery.`,
          "A verified need has remaining quantity.",
          "low",
          [nd.ref],
          { suggestedActor: "government", humanAuthorizationRequired: true },
        ),
      );
    for (const rs of ctx.records
      .filter((r) => r.kind === "resource_aggregate" && money(r.facts?.total) - money(r.facts?.allocated) <= 0)
      .slice(0, 2))
      missing.push(`${rs.title} has nothing unallocated.`);
  } else if (role === "rescue_ngo") {
    const proposed = agg("assignments", "proposed");
    if (count(proposed) > 0 && proposed)
      immediate.push(
        rec(
          `Respond to ${count(proposed)} proposed assignment(s)`,
          "Accept or decline each assignment so the coordinator can reassign if needed.",
          "Assignments are waiting for your organization.",
          "high",
          [proposed.ref],
          { suggestedActor: "rescue_ngo", humanAuthorizationRequired: true },
        ),
      );
    const active = agg("assignments", "accepted") ?? agg("assignments", "en_route");
    if (active)
      immediate.push(
        rec(
          "Keep status and field reports current",
          "Update assignment status and add field reports so coordinators see current conditions.",
          "Active assignments exist for your organization.",
          "medium",
          [active.ref],
          { suggestedActor: "rescue_ngo", humanAuthorizationRequired: true },
        ),
      );
    for (const rs of first(
      ctx.records.filter((r) => r.kind === "resource_aggregate"),
      2,
    ))
      next.push(
        rec(
          `Check ${rs.title.toLowerCase()}`,
          `Organization-reported: ${rs.facts?.total} total, ${rs.facts?.allocated} allocated.`,
          "Resource readiness affects assignments.",
          "low",
          [rs.ref],
          { suggestedActor: "rescue_ngo" },
        ),
      );
    if (staleShelters.length)
      next.push(
        rec(
          "Update shelter occupancy",
          "Some shelter records are out of date.",
          "Outdated records mislead the public.",
          "medium",
          [staleShelters[0].ref],
          { suggestedActor: "rescue_ngo" },
        ),
      );
  } else {
    const open = needs.filter((x) => money(x.facts?.unpledged) > 0).sort((a, b) => money(b.facts?.unpledged) - money(a.facts?.unpledged));
    if (open[0])
      immediate.push(
        rec(
          `Largest remaining need: ${open[0].title}`.slice(0, 80),
          `${open[0].facts?.unpledged} ${open[0].facts?.unit ?? ""} still unpledged; ${open[0].facts?.pledged} pledged (committed) and ${open[0].facts?.delivered} delivered (confirmed).`,
          "A verified need has remaining quantity.",
          "medium",
          [open[0].ref],
          { suggestedActor: "donor" },
        ),
      );
    for (const nd of open.slice(1, 3))
      next.push(
        rec(
          `Consider supporting: ${nd.title}`.slice(0, 80),
          `${nd.facts?.unpledged} ${nd.facts?.unit ?? ""} still unpledged. A pledge is a commitment, not a delivery.`,
          "Verified needs with remaining quantity.",
          "low",
          [nd.ref],
          { suggestedActor: "donor" },
        ),
      );
  }

  if (alerts.length === 0 && role !== "donor") missing.push("No active official alerts are published.");
  if (shelters.length === 0 && role !== "donor") missing.push("No shelter information is available.");
  if (needs.length === 0) missing.push("No verified assistance needs are recorded.");

  const lowData = ctx.records.length < 3 || ctx.missing.length > 1;
  const stale = ctx.records.some((r) => !r.fresh);
  const summary = `${ctx.incidentName ?? "Incident"}: ${alerts.length} active official alert(s), ${shelters.length} shelter record(s), ${needs.length} verified need(s) in the records available to your role.${stale ? " Some records are out of date." : ""}`;
  return {
    situationSummary: summary.slice(0, 600),
    keyObservations: first(observations, 8),
    immediateActions: first(immediate, 6),
    nextSteps: first(next, 6),
    missingInformation: first([...missing, ...ctx.missing], 8),
    uncertainty: {
      level: lowData ? "high" : stale ? "medium" : "medium",
      notes: [
        lowData
          ? "Reliable recommendations are limited by missing information."
          : "Based only on recorded data; conditions may have changed.",
      ],
    },
    limitations,
  };
}
