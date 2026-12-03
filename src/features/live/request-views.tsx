import Link from "next/link";
import { SimulatedMark } from "@/components/feedback/states";
import { Card, PageHeader, StatusTag, Timeline } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import type { RequestRow, TimelineRow } from "@/services/production/requests";

const ROLE_LABEL: Record<string, string> = { citizen: "You", government: "Government", rescue_ngo: "Response team", donor: "Donor" };

export function RequestList({ rows, base, title, subtitle }: { rows: RequestRow[]; base: string; title: string; subtitle: string }) {
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader title={title} subtitle={subtitle} />
      {rows.length === 0 ? <Card className="p-4 text-sm">No requests yet.</Card> : null}
      {rows.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <Link href={`${base}/${r.id}`} className="font-semibold text-fs-action hover:underline">
              {r.category}
            </Link>
            <div className="text-xs text-fs-muted">
              {r.locationText || "Location not given"} · {r.peopleCount} people · {fmtDateTime(r.createdAt)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {r.simulated ? <SimulatedMark /> : null}
            <StatusTag status={r.status} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function RequestDetail({
  request: r,
  timeline,
  children,
}: {
  request: RequestRow;
  timeline: TimelineRow[];
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={r.category} subtitle={`Submitted ${fmtDateTime(r.createdAt)}`} />
      <Card className="space-y-2 p-4">
        <div className="flex flex-wrap gap-2">
          <StatusTag status={r.status} />
          <StatusTag status={r.verificationStatus} />
          {r.simulated ? <SimulatedMark /> : null}
        </div>
        <p className="whitespace-pre-line text-sm">{r.description}</p>
        <p className="text-xs text-fs-muted">
          {r.locationText} · {r.peopleCount} people
        </p>
        {r.decisionNote ? (
          <p className="text-sm">
            <strong>Staff note:</strong> {r.decisionNote}
          </p>
        ) : null}
        <p className="text-xs text-fs-muted">
          User-submitted report. Verification and assignment are decided by authorized staff and do not guarantee a response time.
        </p>
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 text-sm font-semibold">Status history</h2>
        <Timeline
          items={timeline.map((t) => ({
            at: t.createdAt,
            label: t.toStatus.replace(/_/g, " "),
            by: ROLE_LABEL[t.actorRole ?? ""] ?? "System",
            note: t.note ?? undefined,
          }))}
        />
      </Card>
      {children}
    </div>
  );
}
