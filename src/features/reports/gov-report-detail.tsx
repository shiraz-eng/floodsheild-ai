"use client";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { areaName, UserReportLabel } from "@/components/shared/domain";
import { Banner, EmptyState } from "@/components/feedback/states";
import { Button, Card, CardHeader, Field, LinkButton, PageHeader, SeverityTag, StatusTag, Textarea, Timeline } from "@/components/ui/core";
import { Dialog } from "@/components/ui/overlay";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto, verifyRequest } from "@/data/demo/store";

type Decision = "verify" | "reject" | "clarify";
const COPY: Record<Decision, { title: string; cta: string; needNote: boolean }> = {
  verify: { title: "Verify this report", cta: "Verify report", needNote: false },
  reject: { title: "Reject this report", cta: "Reject report", needNote: true },
  clarify: { title: "Request clarification", cta: "Send request", needNote: true },
};

export function GovReportDetail({ id }: { id: string }) {
  const r = useProto((s) => s.data.requests.find((x) => x.id === id), [id]);
  const audit = useProto((s) => s.data.audit.filter((a) => a.entity === id), [id]);
  const [dec, setDec] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  if (!r)
    return (
      <EmptyState
        title="Report not found"
        action={
          <LinkButton href="/government/reports" variant="secondary">
            Back to reports
          </LinkButton>
        }
      />
    );
  const closed = r.status === "rejected" || r.status === "resolved";
  const confirm = () => {
    if (dec && COPY[dec].needNote && note.trim().length < 5) return setErr("Enter a decision note of at least 5 characters.");
    verifyRequest(r.id, dec!, note.trim());
    setDec(null);
    setNote("");
    setErr(null);
  };
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={`${r.id} · ${r.category}`}
        subtitle={`${areaName(r.areaId)} · ${r.location}`}
        actions={
          <>
            <SeverityTag level={r.priority} />
            <StatusTag status={r.status} />
          </>
        }
      />
      {r.clarification && (
        <div className="mb-4">
          <Banner tone="warning" title="Clarification requested from citizen">
            {r.clarification}
          </Banner>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Citizen-submitted information" action={<UserReportLabel />} />
            <dl className="grid gap-3 p-4 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-xs text-fs-muted">Description</dt>
                <dd>{r.description}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">People affected</dt>
                <dd className="font-medium">{r.people}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Submitted</dt>
                <dd className="font-medium">{fmtDateTime(r.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Authorized location</dt>
                <dd className="font-medium">{r.location}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Contact (authorized roles only)</dt>
                <dd className="font-medium">+00 000 0000 (synthetic)</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Evidence" />
            <div className="flex items-center gap-3 p-4 text-sm text-fs-muted">
              <ImageOff aria-hidden className="size-8" />
              {r.evidence ? "Attached" : "No evidence attached. Attachments are deferred in the MVP."}
            </div>
          </Card>
          <Card>
            <CardHeader title="Verification history" />
            <div className="p-4">
              <Timeline items={r.timeline.map((t) => ({ ...t, at: fmtDateTime(t.at) }))} />
            </div>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Decision" subtitle="Authorized human action" />
            <div className="space-y-2 p-4">
              {r.decisionNote && (
                <p className="rounded-fs-md bg-fs-bg p-2 text-sm">
                  <span className="font-semibold">Last decision note:</span> {r.decisionNote}
                </p>
              )}
              <Button className="w-full" disabled={closed || r.verification === "verified"} onClick={() => setDec("verify")}>
                Verify
              </Button>
              <Button variant="secondary" className="w-full" disabled={closed} onClick={() => setDec("clarify")}>
                Request clarification
              </Button>
              <Button variant="danger" className="w-full" disabled={closed} onClick={() => setDec("reject")}>
                Reject
              </Button>
              <p className="text-xs text-fs-muted">
                Verifying confirms the report is credible. It does not dispatch anyone; create a rescue assignment separately.
              </p>
              {r.verification === "verified" && !closed && (
                <LinkButton href="/government/rescue" variant="secondary" className="w-full">
                  Go to rescue coordination
                </LinkButton>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Audit information" />
            <ul className="divide-y divide-fs-border text-sm">
              {audit.length === 0 ? (
                <li className="px-4 py-3 text-fs-muted">No audit events for this report yet.</li>
              ) : (
                audit.map((a) => (
                  <li key={a.id} className="px-4 py-2">
                    <div className="font-medium">{a.action}</div>
                    <div className="text-xs text-fs-muted">
                      {a.actor} · {fmtDateTime(a.at)} · {a.detail}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </Card>
        </div>
      </div>
      <Dialog
        open={!!dec}
        onOpenChange={(o) => {
          if (!o) {
            setDec(null);
            setErr(null);
          }
        }}
        title={dec ? COPY[dec].title : ""}
        description={`${r.id} · ${r.category}`}
      >
        <Field label={dec && COPY[dec].needNote ? "Decision note (required)" : "Decision note (optional)"} error={err}>
          {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDec(null)}>
            Cancel
          </Button>
          <Button variant={dec === "reject" ? "danger" : "primary"} onClick={confirm}>
            {dec ? COPY[dec].cta : ""}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
