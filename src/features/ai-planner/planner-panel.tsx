"use client";
// AI Flood Action Planner prototype: a structured decision-support view (3 sections), NOT a chat UI.
// All output below is canned SIMULATED content; no model is called. It must never look like an official alert.
import { BookOpen, Bot, FileText, Gauge, Loader2, ShieldAlert, Sparkles, UserCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { scenario } from "@/data/demo/scenario";
import { fmtDateTime } from "@/lib/utilities/format";
import { Button, Card, CardHeader, Select, Tag } from "@/components/ui/core";
import { Banner, ErrorState, Skeleton, SimulatedMark } from "@/components/feedback/states";

type Portal = "citizen" | "government";
type Mode = "ai" | "fallback";
type Run = "idle" | "loading" | "done" | "unavailable";

interface Item {
  text: string;
  evidence: string[];
  confidence: "low" | "medium" | "high";
}
interface Output {
  happening: Item[];
  doNow: Item[];
  doNext: Item[];
  uncertainty: string[];
}

const EVIDENCE: Record<string, { type: string; label: string; at: string; href?: string }> = {
  "alert:AL-101": { type: "Official alert", label: "High Flood Warning, Riverside", at: "2026-12-02T08:45:00Z", href: "alerts/AL-101" },
  "alert:AL-102": { type: "Official alert", label: "Flood Advisory, Zone B", at: "2026-12-02T07:00:00Z", href: "alerts/AL-102" },
  "shelter:SH-1": { type: "Verified shelter", label: "Riverside Evacuation Center (120/200)", at: "2026-12-02T08:30:00Z" },
  "shelter:SH-4": { type: "Verified shelter", label: "North District Shelter (140/150)", at: "2026-12-02T08:55:00Z" },
  "reports:agg-riverside": { type: "User reports (aggregate)", label: "5 unverified requests in Riverside", at: "2026-12-02T08:40:00Z" },
  "needs:NEED-001": { type: "Verified need", label: "Drinking water for Riverside", at: "2026-12-02T08:30:00Z" },
};

const OUT: Record<Portal, Record<Mode, Output>> = {
  citizen: {
    ai: {
      happening: [
        {
          text: "An official warning is active for Riverside: the simulated river is above the warning mark and water is rising in low streets.",
          evidence: ["alert:AL-101"],
          confidence: "high",
        },
      ],
      doNow: [
        {
          text: "If your street is flooding, move to higher ground and follow the official warning instructions.",
          evidence: ["alert:AL-101"],
          confidence: "high",
        },
        {
          text: "Riverside Evacuation Center is verified and has space as of 08:30. Confirm before travelling; availability can change.",
          evidence: ["shelter:SH-1"],
          confidence: "medium",
        },
      ],
      doNext: [
        {
          text: "Keep checking official alerts. Submit a help request if you cannot leave safely. Submitting does not guarantee dispatch.",
          evidence: ["alert:AL-101"],
          confidence: "medium",
        },
      ],
      uncertainty: [
        "Shelter occupancy is from 08:30 and may be out of date.",
        "This guidance cannot predict how fast the river will rise.",
      ],
    },
    fallback: {
      happening: [
        {
          text: "Rule-based summary: the latest verified official alert for your area is the High Flood Warning (Riverside).",
          evidence: ["alert:AL-101"],
          confidence: "high",
        },
      ],
      doNow: [
        { text: "Rule: warning active → follow the official instructions in the alert.", evidence: ["alert:AL-101"], confidence: "high" },
      ],
      doNext: [
        {
          text: "Rule: verified shelter listed in the alert → see Shelter Finder for the current verified list.",
          evidence: ["shelter:SH-1"],
          confidence: "medium",
        },
      ],
      uncertainty: ["Fallback output is a fixed rule summary and does not weigh conditions."],
    },
  },
  government: {
    ai: {
      happening: [
        {
          text: "Riverside is the highest-risk area. A critical warning is published and five unverified requests are open there.",
          evidence: ["alert:AL-101", "reports:agg-riverside"],
          confidence: "high",
        },
        {
          text: "North District shelter is at 93% occupancy and may reach capacity soon.",
          evidence: ["shelter:SH-4"],
          confidence: "medium",
        },
      ],
      doNow: [
        {
          text: "Prioritize verification of high-priority Riverside requests (REQ-004, REQ-005, REQ-012).",
          evidence: ["reports:agg-riverside"],
          confidence: "medium",
        },
        {
          text: "Consider directing new arrivals from North District to a shelter with space (SH-1 or SH-2). Requires authorized decision.",
          evidence: ["shelter:SH-4", "shelter:SH-1"],
          confidence: "medium",
        },
      ],
      doNext: [
        {
          text: "Plan drinking-water distribution for Riverside; the need is verified and allocation is planned.",
          evidence: ["needs:NEED-001"],
          confidence: "medium",
        },
        { text: "Review whether the Zone B advisory should be raised if rain continues.", evidence: ["alert:AL-102"], confidence: "low" },
      ],
      uncertainty: ["Report counts are unverified user input.", "No rainfall or river forecast data is connected; no prediction is made."],
    },
    fallback: {
      happening: [
        {
          text: "Rule-based: 1 active critical alert; 5 unverified requests in Riverside; 1 shelter above 90% occupancy.",
          evidence: ["alert:AL-101", "reports:agg-riverside", "shelter:SH-4"],
          confidence: "high",
        },
      ],
      doNow: [
        {
          text: "Rule: unverified high-priority requests > 3 → review the verification queue.",
          evidence: ["reports:agg-riverside"],
          confidence: "medium",
        },
      ],
      doNext: [
        {
          text: "Rule: shelter ≥ 90% → check alternatives; verified needs unfilled → coordinate distribution.",
          evidence: ["shelter:SH-4", "needs:NEED-001"],
          confidence: "medium",
        },
      ],
      uncertainty: ["Fallback applies fixed thresholds only."],
    },
  },
};

function EvidenceList({ refs, portal }: { refs: string[]; portal: Portal }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Evidence references">
      {refs.map((r) => {
        const e = EVIDENCE[r];
        const inner = (
          <>
            <FileText aria-hidden className="size-3" />
            {e ? `${e.type}: ${e.label}` : r}
          </>
        );
        const cls = "inline-flex items-center gap-1 rounded-fs-sm border border-fs-border bg-fs-bg px-1.5 py-0.5 text-xs text-fs-text";
        // Alert detail pages exist only in the citizen portal; government evidence links go to the alerts list.
        const path = e?.href ? (portal === "citizen" ? e.href : e.href.split("/")[0]) : null;
        return (
          <li key={r}>
            {path ? (
              <Link className={cls} href={`/${portal}/${path}`}>
                {inner}
              </Link>
            ) : (
              <span className={cls}>{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const SECTIONS = [
  { key: "happening", n: 1, title: "What is happening?" },
  { key: "doNow", n: 2, title: "What should we do now?" },
  { key: "doNext", n: 3, title: "What should we do next?" },
] as const;

export function PlannerPanel({ portal }: { portal: Portal }) {
  const [mode, setMode] = useState<Mode>("ai");
  const [run, setRun] = useState<Run>("idle");
  const [forceDown, setForceDown] = useState(false);
  const [shown, setShown] = useState<Mode>("ai");
  const out = OUT[portal][shown];

  function generate() {
    setRun("loading");
    setTimeout(() => {
      if (forceDown) {
        // Real behavior (AI_ARCHITECTURE §8): provider failure falls back to rules; if even context is missing, show unavailable.
        if (mode === "ai") {
          setShown("fallback");
          setRun("done");
        } else setRun("unavailable");
      } else {
        setShown(mode);
        setRun("done");
      }
    }, 1100);
  }

  return (
    <div className="space-y-4">
      <Banner tone="info" title="Simulated planner demonstration">
        Output below is canned prototype content using the synthetic scenario. No AI model is called. Guidance is advisory and is never an
        official alert or an authorized action.
      </Banner>

      <Card>
        <CardHeader title="Incident context" action={<SimulatedMark />} />
        <div className="grid gap-4 p-4 md:grid-cols-[1fr_auto]">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-4">
            <div>
              <dt className="text-xs text-fs-muted">Incident</dt>
              <dd className="font-medium">
                {scenario.incident.id} · {scenario.incident.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fs-muted">Data as of</dt>
              <dd className="font-medium">{fmtDateTime(scenario.now)}</dd>
            </div>
            <div>
              <dt className="text-xs text-fs-muted">Records used</dt>
              <dd className="font-medium">
                {portal === "citizen" ? "Official alerts, verified shelters" : "Alerts, shelters, request counts, needs"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fs-muted">View</dt>
              <dd className="font-medium">{portal === "citizen" ? "Citizen-safe" : "Government operations"}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs font-medium text-fs-muted">
              <span className="mb-1 block">Demo: engine</span>
              <Select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className="min-w-44">
                <option value="ai">AI-generated (simulated)</option>
                <option value="fallback">Rule-based fallback</option>
              </Select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={forceDown}
                onChange={(e) => setForceDown(e.target.checked)}
                className="size-4 accent-[#1764B0]"
              />
              Simulate AI unavailable
            </label>
            <Button onClick={generate} disabled={run === "loading"}>
              {run === "loading" ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Sparkles aria-hidden className="size-4" />}
              {run === "done" ? "Regenerate" : "Generate planner view"}
            </Button>
          </div>
        </div>
      </Card>

      <div aria-live="polite">
        {run === "idle" && (
          <Card>
            <div className="p-8 text-center text-sm text-fs-muted">
              Choose an engine and generate the planner view. Nothing runs automatically.
            </div>
          </Card>
        )}
        {run === "loading" && (
          <Card>
            <div className="space-y-3 p-4" aria-busy="true">
              <p className="text-sm font-medium">Preparing planner view from verified records…</p>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </Card>
        )}
        {run === "unavailable" && (
          <Card>
            <ErrorState
              title="Planner unavailable"
              body={
                portal === "citizen"
                  ? "No guidance could be generated. Follow official alerts and contact local authorities."
                  : "No planner output could be produced. Continue with manual coordination; all other features still work."
              }
            />
          </Card>
        )}
      </div>

      {run === "done" && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {shown === "ai" ? (
              <Tag tone="info" icon={Bot}>
                AI-generated guidance (simulated)
              </Tag>
            ) : (
              <Tag tone="neutral" icon={Gauge}>
                Rule-based fallback, not AI-generated
              </Tag>
            )}
            <Tag tone="warning" icon={UserCheck}>
              Human review required
            </Tag>
            {mode === "ai" && shown === "fallback" && (
              <span className="text-xs text-fs-muted">AI was unavailable; showing the rule-based fallback instead.</span>
            )}
            <span className="text-xs text-fs-muted">
              Generated {fmtDateTime(scenario.now)} · data as of {fmtDateTime(scenario.now)}
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {SECTIONS.map((s) => (
              <Card key={s.key} className="flex flex-col">
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-fs-sm bg-fs-navy text-xs font-semibold text-white">
                        {s.n}
                      </span>
                      {s.title}
                    </span>
                  }
                />
                <ul className="flex-1 space-y-4 p-4">
                  {out[s.key].map((it, i) => (
                    <li key={i} className="text-sm">
                      <p className="text-fs-text">{it.text}</p>
                      <p className="mt-1 text-xs text-fs-muted">Confidence: {it.confidence}</p>
                      <EvidenceList refs={it.evidence} portal={portal} />
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <ShieldAlert aria-hidden className="size-4 text-fs-warning" />
                    Uncertainty and limitations
                  </span>
                }
              />
              <ul className="list-disc space-y-1 p-4 pl-8 text-sm">
                {out.uncertainty.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <BookOpen aria-hidden className="size-4" />
                    Source references
                  </span>
                }
              />
              <ul className="space-y-2 p-4 text-sm">
                {Object.entries(EVIDENCE)
                  .filter(([k]) =>
                    Object.values(out)
                      .flat()
                      .some((x) => typeof x !== "string" && x.evidence.includes(k)),
                  )
                  .map(([k, e]) => (
                    <li key={k} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className="font-medium">{e.type}:</span> {e.label}
                      </span>
                      <span className="text-xs text-fs-muted">{fmtDateTime(e.at)}</span>
                    </li>
                  ))}
              </ul>
            </Card>
          </div>
          <Banner tone="warning" title={portal === "citizen" ? "Not an official alert" : "Human authorization required"}>
            {portal === "citizen"
              ? "This guidance is advisory. Official warnings are shown only on the Alerts page. Follow official instructions."
              : "These are suggestions. Verification, assignments, shelter changes and any dispatch must be authorized by an authorized person in the relevant screen. The planner cannot take actions."}
          </Banner>
        </>
      )}
    </div>
  );
}
