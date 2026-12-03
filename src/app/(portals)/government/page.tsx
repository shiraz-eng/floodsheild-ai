"use client";
import Link from "next/link";
import { areaName, CapacityBar, UserReportLabel } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, CardHeader, Kpi, LinkButton, PageHeader, SeverityTag, StatusTag } from "@/components/ui/core";
import { SimulatedMark } from "@/components/feedback/states";
import { fmtTime, pct, relTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

const G = "/government";

export default function CommandCenter() {
  const d = useProto((s) => s.data);
  const pending = d.requests.filter((r) => r.verification === "unverified" && r.status !== "rejected");
  const priority = pending.filter((r) => r.priority === "high");
  const activeAsg = d.assignments.filter((a) => a.status !== "completed" && a.status !== "declined");
  const open = d.shelters.filter((s) => s.verification === "verified" && s.operational !== "closed");
  const units = d.resources.reduce((a, r) => ({ total: a.total + r.total, alloc: a.alloc + r.allocated }), { total: 0, alloc: 0 });

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Emergency Command Center"
        subtitle="Overview of the simulated flood situation and response. Decisions on verification and dispatch are made by authorized staff."
        actions={
          <>
            <SimulatedMark />
            <LinkButton href={`${G}/planner`} variant="secondary">
              AI Flood Action Planner
            </LinkButton>
          </>
        }
      />
      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          value={d.incidents.filter((i) => i.status === "responding" || i.status === "active").length}
          label="Active incidents"
          tone="critical"
          href={`${G}/incidents`}
        />
        <Kpi value={pending.length} label="Reports pending verification" tone="warning" href={`${G}/reports`} />
        <Kpi value={activeAsg.length} label="Active rescue assignments" tone="info" href={`${G}/rescue`} />
        <Kpi value={`${open.length} / ${d.shelters.length}`} label="Verified, operating shelters" tone="success" href={`${G}/shelters`} />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Incident overview map"
            subtitle={`${d.incident.id} · ${d.incident.name}`}
            action={<SeverityTag level={d.incident.severity} />}
          />
          <div className="p-4">
            <MapPanel shelters={d.shelters} height={300} controls={false} label="Incident overview map" />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Resource availability"
            action={
              <Link href={`${G}/resources`} className="text-sm font-medium text-fs-action">
                Manage
              </Link>
            }
          />
          <div className="space-y-3 p-4 text-sm">
            <p>
              {units.total - units.alloc} of {units.total} units free ({pct(units.total - units.alloc, units.total)}%)
            </p>
            <ul className="space-y-2">
              {d.resources.slice(0, 4).map((r) => (
                <li key={r.id} className="flex justify-between">
                  <span>{r.label}</span>
                  <span className="tabular-nums text-fs-muted">
                    {r.total - r.allocated} / {r.total}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-fs-muted">Simulated inventory.</p>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Priority reports"
            subtitle="High-priority, not yet verified"
            action={
              <LinkButton href={`${G}/reports`} variant="ghost" className="min-h-9">
                Open verification queue
              </LinkButton>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <caption className="sr-only">Priority unverified reports</caption>
              <thead className="bg-fs-bg text-xs uppercase text-fs-muted">
                <tr>
                  <th scope="col" className="px-4 py-2">
                    Report
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Area
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fs-border">
                {priority.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <Link href={`${G}/reports/${r.id}`} className="font-semibold text-fs-action hover:underline">
                        {r.id}
                      </Link>{" "}
                      <span className="text-fs-muted">{r.category}</span> <UserReportLabel>User report</UserReportLabel>
                    </td>
                    <td className="px-4 py-3">{areaName(r.areaId)}</td>
                    <td className="px-4 py-3">
                      <SeverityTag level={r.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusTag status={r.status} />
                    </td>
                  </tr>
                ))}
                {priority.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-fs-muted">
                      No high-priority unverified reports.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Operational shelters"
            action={
              <Link href={`${G}/shelters`} className="text-sm font-medium text-fs-action">
                All
              </Link>
            }
          />
          <ul className="divide-y divide-fs-border">
            {open.slice(0, 4).map((s) => (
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
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Recent operational activity"
          action={
            <Link href={`${G}/audit`} className="text-sm font-medium text-fs-action">
              Audit log
            </Link>
          }
        />
        <ul className="divide-y divide-fs-border">
          {d.audit.slice(0, 6).map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 px-4 py-2 text-sm">
              <span className="w-12 tabular-nums text-fs-muted">{fmtTime(a.at)}</span>
              <span className="font-medium">{a.actor}</span>
              <span className="text-fs-muted">{a.detail}</span>
              <span className="ml-auto text-xs text-fs-muted">
                {a.entity} · {relTime(a.at)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
