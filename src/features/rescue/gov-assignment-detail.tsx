"use client";
import Link from "next/link";
import { useState } from "react";
import { areaName, teamName } from "@/components/shared/domain";
import { Banner, EmptyState } from "@/components/feedback/states";
import { Button, Card, CardHeader, LinkButton, PageHeader, SeverityTag, StatusTag, Timeline } from "@/components/ui/core";
import { Dialog } from "@/components/ui/overlay";
import type { AssignmentStatus } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { setAssignmentStatus, useProto } from "@/data/demo/store";

const NEXT: Partial<Record<AssignmentStatus, { to: AssignmentStatus; label: string }[]>> = {
  proposed: [
    { to: "accepted", label: "Record: team accepted" },
    { to: "declined", label: "Record: team declined" },
  ],
  accepted: [{ to: "en_route", label: "Record: en route" }],
  en_route: [{ to: "completed", label: "Record: completed" }],
};

export function GovAssignmentDetail({ id }: { id: string }) {
  const a = useProto((s) => s.data.assignments.find((x) => x.id === id), [id]);
  const team = useProto((s) => s.data.teams.find((t) => t.id === a?.teamId), [a?.teamId]);
  const [pending, setPending] = useState<{ to: AssignmentStatus; label: string } | null>(null);
  if (!a)
    return (
      <EmptyState
        title="Assignment not found"
        action={
          <LinkButton href="/government/rescue" variant="secondary">
            Back
          </LinkButton>
        }
      />
    );
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={`${a.id} · ${areaName(a.areaId)}`}
        subtitle={`Incident ${a.incidentId}${a.requestId ? ` · report ${a.requestId}` : ""}`}
        actions={
          <>
            <SeverityTag level={a.priority} />
            <StatusTag status={a.status} />
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Instructions" />
            <div className="space-y-3 p-4 text-sm">
              <p>{a.instructions}</p>
              <div>
                <p className="text-xs text-fs-muted">Resources required</p>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {a.resourcesNeeded.map((r) => (
                    <li key={r} className="rounded-fs-sm border border-fs-border bg-fs-bg px-2 py-1">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Progress timeline" />
            <div className="p-4">
              <Timeline items={a.timeline.map((t) => ({ ...t, at: fmtDateTime(t.at) }))} />
            </div>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Authorized team" />
            <dl className="space-y-2 p-4 text-sm">
              <div>
                <dt className="text-xs text-fs-muted">Team</dt>
                <dd className="font-medium">
                  {teamName(a.teamId)}
                  {team ? ` · ${team.members} members` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Authorized by</dt>
                <dd className="font-medium">{a.authorizedBy}</dd>
              </div>
              {a.requestId && (
                <div>
                  <dt className="text-xs text-fs-muted">Linked report</dt>
                  <dd>
                    <Link href={`/government/reports/${a.requestId}`} className="font-medium text-fs-action hover:underline">
                      {a.requestId}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Status updates" subtitle="Normally reported by the team" />
            <div className="space-y-2 p-4">
              {(NEXT[a.status] ?? []).map((n) => (
                <Button key={n.to} variant={n.to === "declined" ? "danger" : "secondary"} className="w-full" onClick={() => setPending(n)}>
                  {n.label}
                </Button>
              ))}
              {!NEXT[a.status] && <p className="text-sm text-fs-muted">No further updates.</p>}
              <p className="text-xs text-fs-muted">Prototype shortcut: lets you play the team&apos;s updates.</p>
            </div>
          </Card>
        </div>
      </div>
      <Dialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Confirm status update"
        description={`${a.id} → ${pending?.to.replace("_", " ")}`}
      >
        <Banner tone="warning" title="Human authorization">
          Status changes are recorded in the audit log under the authorized account.
        </Banner>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPending(null)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setAssignmentStatus(a.id, pending!.to);
              setPending(null);
            }}
          >
            Confirm
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
