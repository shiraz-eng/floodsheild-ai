"use client";
import { areaName, UserReportLabel } from "@/components/shared/domain";
import { Banner, EmptyState, SYNC_LABEL, SyncBadge } from "@/components/feedback/states";
import { Card, CardHeader, LinkButton, PageHeader, StatusTag, Timeline } from "@/components/ui/core";
import { fmtDateTime, relTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export function CitizenRequestDetail({ id }: { id: string }) {
  const r = useProto((s) => s.data.requests.find((x) => x.id === id), [id]);
  if (!r)
    return (
      <EmptyState
        title="Request not found"
        body="Requests you submit appear here after the server confirms receipt."
        action={
          <LinkButton href="/citizen/requests" variant="secondary">
            Back to my requests
          </LinkButton>
        }
      />
    );
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`${r.id} · ${r.category}`}
        subtitle={`${areaName(r.areaId)} · ${r.location}`}
        actions={<StatusTag status={r.status} />}
      />
      {r.clarification && (
        <div className="mb-4">
          <Banner tone="warning" title="Clarification requested">
            {r.clarification}
          </Banner>
        </div>
      )}
      {r.status === "rejected" && (
        <div className="mb-4">
          <Banner tone="critical" title="Request closed">
            {r.decisionNote ?? "This request was closed by authorized staff."}
          </Banner>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Request summary" action={<UserReportLabel>Your submission</UserReportLabel>} />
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
                <dt className="text-xs text-fs-muted">Attachments</dt>
                <dd className="text-fs-muted">Deferred in MVP</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Last updated</dt>
                <dd className="font-medium">
                  {fmtDateTime(r.updatedAt)} ({relTime(r.updatedAt)})
                </dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Status timeline" subtitle="Updates are entered by authorized personnel." />
            <div className="p-4">
              <Timeline items={r.timeline.map((t) => ({ ...t, at: fmtDateTime(t.at) }))} />
            </div>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Verification" />
            <div className="space-y-2 p-4 text-sm">
              <StatusTag status={r.verification} />
              <p className="text-fs-muted">
                {r.verification === "verified"
                  ? "Authorized staff verified this request."
                  : r.verification === "rejected"
                    ? "Authorized staff did not verify this request."
                    : "Not yet verified by authorized staff. Verification does not guarantee dispatch."}
              </p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Delivery / synchronization" action={<SyncBadge state={r.sync} />} />
            <p className="p-4 text-sm text-fs-muted">{SYNC_LABEL[r.sync].hint} (simulated)</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
