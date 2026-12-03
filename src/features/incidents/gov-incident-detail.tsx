"use client";
import Link from "next/link";
import { areaName, CapacityBar, OfficialAlertCard, teamName, UserReportLabel } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, CardHeader, LinkButton, PageHeader, SeverityTag, StatusTag, Timeline } from "@/components/ui/core";
import { EmptyState } from "@/components/feedback/states";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export function GovIncidentDetail({ id }: { id: string }) {
  const d = useProto((s) => s.data);
  const inc = d.incidents.find((i) => i.id === id);
  if (!inc)
    return (
      <EmptyState
        title="Incident not found"
        action={
          <LinkButton href="/government/incidents" variant="secondary">
            Back to incidents
          </LinkButton>
        }
      />
    );
  const isActive = inc.id === d.incident.id;
  const G = "/government";
  const alerts = d.alerts.filter((a) => inc.areaIds.includes(a.areaId));
  const reqs = d.requests.filter((r) => inc.areaIds.includes(r.areaId));
  const asg = d.assignments.filter((a) => inc.areaIds.includes(a.areaId));
  const shel = d.shelters.filter((s) => inc.areaIds.includes(s.areaId));
  const timeline = [
    { at: fmtDateTime(inc.startedAt), label: "Incident opened", by: "Government coordinator" },
    ...d.audit
      .filter((a) => isActive && ["INC-004"].includes(a.entity) === false)
      .slice(0, 5)
      .reverse()
      .map((a) => ({ at: fmtDateTime(a.at), label: a.detail, by: a.actor })),
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={`${inc.id} · ${inc.name}`}
        subtitle={inc.summary}
        actions={
          <>
            <SeverityTag level={inc.severity} />
            <StatusTag status={inc.status} />
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Affected-area map" />
            <div className="p-4">
              <MapPanel shelters={shel} height={300} label="Incident map" />
            </div>
          </Card>
          <Card>
            <CardHeader
              title={`Citizen reports (${reqs.length})`}
              action={
                <Link href={`${G}/reports`} className="text-sm font-medium text-fs-action">
                  Verification queue
                </Link>
              }
            />
            <ul className="divide-y divide-fs-border">
              {reqs.slice(0, 6).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
                  <span>
                    <Link href={`${G}/reports/${r.id}`} className="font-semibold text-fs-action hover:underline">
                      {r.id}
                    </Link>{" "}
                    {r.category} · {areaName(r.areaId)} <UserReportLabel>User report</UserReportLabel>
                  </span>
                  <StatusTag status={r.status} />
                </li>
              ))}
              {reqs.length === 0 && <li className="px-4 py-6 text-center text-sm text-fs-muted">No reports.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader
              title={`Rescue assignments (${asg.length})`}
              action={
                <Link href={`${G}/rescue`} className="text-sm font-medium text-fs-action">
                  Coordination
                </Link>
              }
            />
            <ul className="divide-y divide-fs-border">
              {asg.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
                  <span>
                    <Link href={`${G}/rescue/${a.id}`} className="font-semibold text-fs-action hover:underline">
                      {a.id}
                    </Link>{" "}
                    {teamName(a.teamId)} · {areaName(a.areaId)}
                  </span>
                  <StatusTag status={a.status} />
                </li>
              ))}
              {asg.length === 0 && <li className="px-4 py-6 text-center text-sm text-fs-muted">No assignments.</li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Related official alerts" />
            <div className="space-y-3 p-3">
              {alerts.slice(0, 3).map((a) => (
                <OfficialAlertCard key={a.id} alert={a} compact />
              ))}
              {alerts.length === 0 && <p className="text-sm text-fs-muted">No alerts.</p>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Shelters" />
            <ul className="divide-y divide-fs-border">
              {shel.map((s) => (
                <li key={s.id} className="space-y-1 px-4 py-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium">{s.name}</span>
                    <StatusTag status={s.operational} />
                  </div>
                  <CapacityBar shelter={s} />
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Operational timeline" />
            <div className="p-4">
              <Timeline items={timeline} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
