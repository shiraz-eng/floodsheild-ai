"use client";
// Real-mode AI Flood Action Planner view. Calls POST /api/planner ONLY when the user presses the button (never on render, filter change or
// refresh). A structured decision-support view, not a chat. The execution mode shown is the mode the server reports, never assumed.
import { Loader2, RefreshCw, ShieldAlert, UserCheck } from "lucide-react";
import { useState } from "react";
import { Banner, SimulatedMark } from "@/components/feedback/states";
import { Button, Card, CardHeader, StatusTag, Tag } from "@/components/ui/core";
import type { PlannerOutput, Recommendation } from "@/lib/ai/types";
import { fmtDateTime } from "@/lib/utilities/format";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; output: PlannerOutput }
  | { kind: "error"; title: string; body: string; retry: boolean };

const REASON: Record<string, string> = {
  disabled: "The AI provider is not enabled, so guidance comes from fixed rules.",
  no_key: "No AI credentials are configured, so guidance comes from fixed rules.",
  invalid_credentials: "The AI provider rejected its credentials, so guidance comes from fixed rules.",
  rate_limit: "The AI provider or usage limit was reached, so guidance comes from fixed rules.",
  timeout: "The AI provider took too long, so guidance comes from fixed rules.",
  network: "The AI provider could not be reached, so guidance comes from fixed rules.",
  invalid_output: "The AI response failed validation and was discarded, so guidance comes from fixed rules.",
  unsafe_output: "The AI response failed safety checks and was discarded, so guidance comes from fixed rules.",
  unsupported_model: "The configured AI model is not supported, so guidance comes from fixed rules.",
  provider_error: "The AI provider returned an error, so guidance comes from fixed rules.",
  insufficient_context: "There is not enough recorded information to ground an AI response.",
};

function isPlannerOutput(x: unknown): x is PlannerOutput {
  const o = x as PlannerOutput | null;
  return (
    !!o && o.schemaVersion === 1 && Array.isArray(o.immediateActions) && Array.isArray(o.nextSteps) && Array.isArray(o.evidenceReferences)
  );
}

export function LivePlanner({ audience }: { audience: "citizen" | "government" | "rescue" | "donor" }) {
  const [st, setSt] = useState<State>({ kind: "idle" });

  async function generate() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setSt({
        kind: "error",
        title: "You are offline",
        body: "The planner needs a connection to your account's server. No plan was generated, and none is shown from earlier.",
        retry: true,
      });
      return;
    }
    setSt({ kind: "loading" });
    try {
      const res = await fetch("/api/planner", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const body = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403)
        return setSt({
          kind: "error",
          title: "Not authorized",
          body: "Your account cannot use the planner. Sign in again or contact your administrator.",
          retry: false,
        });
      if (res.status === 429)
        return setSt({
          kind: "error",
          title: "Too many requests",
          body: "Please wait a minute before generating another plan.",
          retry: true,
        });
      if (!res.ok)
        return setSt({
          kind: "error",
          title: "Planner unavailable",
          body: "The planner could not produce guidance right now. Please try again.",
          retry: true,
        });
      if (!isPlannerOutput(body?.output))
        return setSt({
          kind: "error",
          title: "Invalid response",
          body: "The response could not be validated and was not shown.",
          retry: true,
        });
      setSt({ kind: "done", output: body.output });
    } catch {
      setSt({ kind: "error", title: "Connection problem", body: "The request failed. No plan was generated.", retry: true });
    }
  }

  const o = st.kind === "done" ? st.output : null;
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="space-y-1 text-sm">
          <div className="font-semibold">Active incident (single-incident MVP) · {audience} view</div>
          <div className="text-fs-muted">Plans are generated only when you press the button and use records your account may see.</div>
        </div>
        <div className="flex items-center gap-2">
          {o ? <ModeBadge o={o} /> : null}
          <Button onClick={generate} disabled={st.kind === "loading"}>
            {st.kind === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
            {o ? "Refresh plan" : "Generate plan"}
          </Button>
        </div>
      </Card>

      <div aria-live="polite">
        {st.kind === "idle" ? (
          <Card className="p-6 text-sm text-fs-muted">
            No plan yet. Press “Generate plan” to see a situation summary, immediate actions and next steps. The plan is advisory and may
            rely on rule-based guidance.
          </Card>
        ) : null}
        {st.kind === "loading" ? <Card className="p-6 text-sm">Preparing plan from authorized records…</Card> : null}
        {st.kind === "error" ? (
          <Banner
            tone="critical"
            title={st.title}
            action={
              st.retry ? (
                <Button variant="secondary" onClick={generate}>
                  Retry
                </Button>
              ) : undefined
            }
          >
            {st.body}
          </Banner>
        ) : null}
      </div>

      {o ? <Result o={o} /> : null}
    </div>
  );
}

function ModeBadge({ o }: { o: PlannerOutput }) {
  if (o.executionMode === "rule_fallback") return <Tag tone="neutral">Rule-based fallback — not AI-generated</Tag>;
  return <Tag tone="info">{o.executionMode === "mock" ? "Test provider (mock)" : "AI-generated"}</Tag>;
}

function RecList({ items, empty }: { items: Recommendation[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-fs-muted">{empty}</p>;
  return (
    <ol className="space-y-3">
      {items.map((r) => (
        <li key={r.id} className="rounded-md border border-fs-input p-3">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm">{r.title}</strong>
            <Tag tone={r.priority === "high" ? "warning" : "neutral"}>Priority: {r.priority}</Tag>
            {r.humanAuthorizationRequired ? (
              <Tag tone="info" icon={UserCheck}>
                Requires authorized human action
              </Tag>
            ) : null}
          </div>
          <p className="mt-1 text-sm">{r.description}</p>
          <p className="mt-1 text-xs text-fs-muted">Why: {r.rationale}</p>
          {r.preconditions.length ? <p className="mt-1 text-xs text-fs-muted">Before acting: {r.preconditions.join("; ")}</p> : null}
          <p className="mt-1 text-xs text-fs-muted">Evidence: {r.evidence.join(", ")}</p>
        </li>
      ))}
    </ol>
  );
}

function Result({ o }: { o: PlannerOutput }) {
  const stale = o.evidenceReferences.some((e) => !e.fresh);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {o.executionMode === "rule_fallback" ? (
          <Banner tone="info" title="Rule-based guidance">
            {REASON[o.fallbackReason ?? "disabled"] ?? REASON.disabled} It is not AI-generated.
          </Banner>
        ) : null}
        <Card>
          <CardHeader title="What is happening" subtitle={`Records as of ${fmtDateTime(o.contextAsOf)}`} />
          <div className="space-y-3 p-4 pt-0">
            <p className="text-sm">{o.situationSummary}</p>
            <ul className="space-y-2">
              {o.keyObservations.map((k, i) => (
                <li key={i} className="flex flex-wrap items-start gap-2 text-sm">
                  <Tag tone={k.status === "observed_fact" ? "success" : "warning"}>
                    {k.status === "observed_fact" ? "Verified or official" : k.status === "unverified" ? "Unverified" : "Unknown"}
                  </Tag>
                  <span>{k.text}</span>
                  <span className="text-xs text-fs-muted">({k.evidence.join(", ")})</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card>
          <CardHeader title="What to do now" subtitle="Advisory suggestions in order of priority" />
          <div className="p-4 pt-0">
            <RecList items={o.immediateActions} empty="No immediate actions can be suggested from the available records." />
          </div>
        </Card>
        <Card>
          <CardHeader title="What to do next" subtitle="Follow-up planning" />
          <div className="p-4 pt-0">
            <RecList items={o.nextSteps} empty="No follow-up steps can be suggested from the available records." />
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card>
          <CardHeader title="Evidence" subtitle="Records this plan cites" />
          <ul className="space-y-2 p-4 pt-0 text-sm">
            {o.evidenceReferences.length === 0 ? <li className="text-fs-muted">No records cited.</li> : null}
            {o.evidenceReferences.map((e) => (
              <li key={e.ref} className="rounded-md border border-fs-input p-2">
                <div className="font-medium">{e.title}</div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-fs-muted">
                  <span>{e.kind.replace(/_/g, " ")}</span>
                  <StatusTag
                    status={
                      e.verification === "not_applicable" ? "unverified" : e.verification === "official" ? "verified" : e.verification
                    }
                  />
                  <span>{fmtDateTime(e.updatedAt)}</span>
                  <Tag tone={e.fresh ? "success" : "warning"}>{e.fresh ? "Recent" : "Out of date"}</Tag>
                  {e.simulated ? <SimulatedMark /> : null}
                </div>
                <div className="break-all text-xs text-fs-muted">{e.ref}</div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Limitations" />
          <div className="space-y-2 p-4 pt-0 text-sm">
            <p>
              Uncertainty: <strong>{o.uncertainty.level}</strong>
              {stale ? " (some cited records are out of date)" : ""}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {[...o.uncertainty.notes, ...o.limitations].map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
            {o.missingInformation.length ? (
              <>
                <p className="font-medium">Missing information</p>
                <ul className="list-disc space-y-1 pl-5">
                  {o.missingInformation.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <div className="flex items-start gap-2 rounded-md bg-fs-info-bg p-2 text-fs-info">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{o.disclaimer}</span>
            </div>
            {o.scenarioType === "simulated" ? <SimulatedMark>Simulated scenario data. Not a live flood prediction.</SimulatedMark> : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
