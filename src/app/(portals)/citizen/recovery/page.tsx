"use client";
import Link from "next/link";
import { areaName, AssistanceProgress as Progress, UserReportLabel } from "@/components/shared/domain";
import { Card, CardHeader, LinkButton, PageHeader, StatusTag, Tag } from "@/components/ui/core";
import { EmptyState, SyncBadge } from "@/components/feedback/states";
import { DEMO_CITIZEN_ID } from "@/data/demo/scenario";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function Recovery() {
  const damage = useProto((s) => s.data.damage.filter((d) => d.ownerId === DEMO_CITIZEN_ID));
  const outbox = useProto((s) => s.outbox.filter((o) => o.kind === "damage" && o.state !== "received"));
  const needs = useProto((s) =>
    s.data.needs.filter((n) => (n.type === "recovery" && n.areaId === "a-zoneb") || (n.type === "recovery" && n.areaId === "a-north")),
  );
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Recovery Assistance"
        subtitle="Track damage you reported and recovery needs in your area. Assistance is planned by authorized staff; status is not a guarantee of timing."
        actions={<LinkButton href="/citizen/damage">Report damage</LinkButton>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Your damage reports" />
          <ul className="divide-y divide-fs-border">
            {outbox.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>{o.title}</span>
                <SyncBadge state={o.state} />
              </li>
            ))}
            {damage.map((d) => (
              <li key={d.id} className="space-y-1 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    {d.id} · {d.category}
                  </span>
                  <StatusTag status={d.verification} />
                </div>
                <p className="text-fs-muted">
                  {areaName(d.areaId)} · {d.location} · {fmtDateTime(d.createdAt)}
                </p>
                <p>{d.description}</p>
                {d.needId && <p className="text-xs text-fs-muted">Linked recovery need: {d.needId}</p>}
              </li>
            ))}
            {damage.length + outbox.length === 0 && (
              <li>
                <EmptyState title="No damage reports yet" />
              </li>
            )}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Recovery needs in your area" action={<UserReportLabel>Includes unverified needs</UserReportLabel>} />
          <ul className="divide-y divide-fs-border">
            {needs.map((n) => (
              <li key={n.id} className="space-y-2 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-semibold">{n.title}</span>
                    <div className="text-xs text-fs-muted">
                      {n.id} · {areaName(n.areaId)}
                    </div>
                  </div>
                  {n.verification === "verified" ? <Tag tone="success">Verified</Tag> : <Tag tone="neutral">Awaiting verification</Tag>}
                </div>
                <Progress status={n.assistance} />
                <p className="text-xs text-fs-muted">
                  Updated {fmtDateTime(n.updatedAt)} by authorized staff. De-identified: no personal details are shown.
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="mt-4 text-xs text-fs-muted">
        Need donations or compensation? Those are outside this prototype: no payments or compensation processing.{" "}
        <Link href="/citizen/help" className="text-fs-action underline">
          Request help
        </Link>
      </p>
    </div>
  );
}
