"use client";
import { useState } from "react";
import { Card, CardHeader, Kpi, PageHeader, Select } from "@/components/ui/core";
import { Donut, SimpleBar, TrendChart } from "@/components/charts/charts";
import { EmptyState, SimulatedMark } from "@/components/feedback/states";
import { pct } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

// Synthetic hourly series for the trend chart (not derived from the data model; labeled as such).
const TREND = [
  { t: "03:00", reports: 1, verified: 0 },
  { t: "04:00", reports: 2, verified: 1 },
  { t: "05:00", reports: 3, verified: 1 },
  { t: "06:00", reports: 5, verified: 2 },
  { t: "07:00", reports: 8, verified: 4 },
  { t: "08:00", reports: 12, verified: 6 },
  { t: "09:00", reports: 12, verified: 7 },
];

export default function Analytics() {
  const d = useProto((s) => s.data);
  const [inc, setInc] = useState("INC-004");
  const [range, setRange] = useState("all");
  const reqs = d.requests;
  const verified = reqs.filter((r) => r.verification === "verified").length;
  const rejected = reqs.filter((r) => r.verification === "rejected").length;
  const pending = reqs.length - verified - rejected;
  const asg = (s: string) => d.assignments.filter((a) => a.status === s).length;
  const shelters = d.shelters.filter((s) => s.verification === "verified");
  const dist = (s: string) => d.distributions.filter((x) => x.status === s).length;
  const trend = range === "all" ? TREND : TREND.slice(-Number(range));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Analytics"
        subtitle="Counts derived from the simulated scenario data. No response-time or outcome claims are made."
        actions={<SimulatedMark />}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="text-xs font-medium text-fs-muted">
          <span className="mb-1 block">Incident</span>
          <Select value={inc} onChange={(e) => setInc(e.target.value)}>
            {d.incidents.map((i) => (
              <option key={i.id} value={i.id}>
                {i.id} · {i.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-xs font-medium text-fs-muted">
          <span className="mb-1 block">Trend window</span>
          <Select value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="all">Since incident start</option>
            <option value="3">Last 3 hours</option>
            <option value="5">Last 5 hours</option>
          </Select>
        </label>
      </div>
      {inc !== "INC-004" ? (
        <Card>
          <EmptyState
            title="No simulated data for this incident"
            body="Only the active scenario (INC-004) has report and assignment data."
          />
        </Card>
      ) : (
        <>
          <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi value={reqs.length} label="Citizen reports" />
            <Kpi value={`${pct(verified, reqs.length)}%`} label="Reports verified" tone="success" />
            <Kpi value={asg("completed")} label="Assignments completed" tone="info" />
            <Kpi value={d.distributions.filter((x) => x.status === "delivered").length} label="Distributions delivered" tone="success" />
          </section>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title="Incident trend" subtitle="Reports per hour (synthetic series, not from the data model)" />
              <div className="p-4">
                <TrendChart
                  data={trend}
                  xKey="t"
                  series={[
                    { key: "reports", label: "Reports" },
                    { key: "verified", label: "Verified" },
                  ]}
                />
              </div>
              <details className="border-t border-fs-border px-4 py-2 text-xs">
                <summary className="min-h-8 cursor-pointer font-medium">Data table</summary>
                <table className="mt-2 w-full text-left">
                  <caption className="sr-only">Reports per hour</caption>
                  <thead>
                    <tr>
                      <th scope="col">Hour</th>
                      <th scope="col">Reports</th>
                      <th scope="col">Verified</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trend.map((r) => (
                      <tr key={r.t}>
                        <td>{r.t}</td>
                        <td>{r.reports}</td>
                        <td>{r.verified}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </Card>
            <Card>
              <CardHeader title="Report verification" subtitle="Live from current prototype data" />
              <div className="grid items-center gap-2 p-4 sm:grid-cols-2">
                <Donut
                  data={[
                    { name: "Verified", value: verified, color: "#15803D" },
                    { name: "Pending", value: pending, color: "#B45309" },
                    { name: "Rejected", value: rejected, color: "#B91C1C" },
                  ]}
                />
                <ul className="space-y-1 text-sm">
                  <li>
                    Verified: <strong>{verified}</strong>
                  </li>
                  <li>
                    Pending / in review: <strong>{pending}</strong>
                  </li>
                  <li>
                    Rejected: <strong>{rejected}</strong>
                  </li>
                </ul>
              </div>
            </Card>
            <Card>
              <CardHeader title="Assignment progress" />
              <div className="p-4">
                <SimpleBar
                  data={[
                    { s: "Proposed", n: asg("proposed") },
                    { s: "Accepted", n: asg("accepted") },
                    { s: "En route", n: asg("en_route") },
                    { s: "Completed", n: asg("completed") },
                    { s: "Declined", n: asg("declined") },
                  ]}
                  xKey="s"
                  series={[{ key: "n", label: "Assignments" }]}
                />
              </div>
            </Card>
            <Card>
              <CardHeader title="Shelter utilization" subtitle="Verified shelters, occupancy %" />
              <div className="p-4">
                <SimpleBar
                  data={shelters.map((s) => ({ s: s.name.split(" ")[0], pct: pct(s.occupancy, s.capacity) }))}
                  xKey="s"
                  series={[{ key: "pct", label: "Occupancy %", color: "#B45309" }]}
                />
              </div>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Relief distribution" />
              <div className="grid grid-cols-3 gap-3 p-4 text-center text-sm">
                <div>
                  <div className="text-2xl font-semibold">{dist("planned")}</div>Planned
                </div>
                <div>
                  <div className="text-2xl font-semibold">{dist("in_transit")}</div>In transit
                </div>
                <div>
                  <div className="text-2xl font-semibold">{dist("delivered")}</div>Delivered
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
