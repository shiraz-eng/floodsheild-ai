"use client";
import { useMemo, useState } from "react";
import { OfficialAlertCard } from "@/components/shared/domain";
import { Input, PageHeader, Select } from "@/components/ui/core";
import { Tabs } from "@/components/ui/overlay";
import { Card } from "@/components/ui/core";
import { EmptyState } from "@/components/feedback/states";
import { useProto } from "@/data/demo/store";

export default function CitizenAlerts() {
  const alerts = useProto((s) => s.data.alerts.filter((a) => a.status !== "draft"));
  const [tab, setTab] = useState("active");
  const [q, setQ] = useState("");
  const [sev, setSev] = useState("all");
  const tabOf = (s: string) => (s === "active" ? "active" : s === "advisory" ? "advisory" : "past");
  const counts = useMemo(
    () => ({
      active: alerts.filter((a) => tabOf(a.status) === "active").length,
      advisory: alerts.filter((a) => tabOf(a.status) === "advisory").length,
      past: alerts.filter((a) => tabOf(a.status) === "past").length,
    }),
    [alerts],
  );
  const list = alerts.filter(
    (a) =>
      (tab === "all" || tabOf(a.status) === tab) &&
      (sev === "all" || a.severity === sev) &&
      `${a.title} ${a.body}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Flood Alerts"
        subtitle="Official warnings and updates for your area. Only government-published, verified alerts appear here."
      />
      <Card>
        <Tabs
          label="Alert groups"
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "all", label: "All alerts" },
            { value: "active", label: "Active", count: counts.active },
            { value: "advisory", label: "Advisory", count: counts.advisory },
            { value: "past", label: "Past", count: counts.past },
          ]}
        />
        <div className="flex flex-wrap gap-3 p-3">
          <label className="min-w-48 flex-1">
            <span className="sr-only">Search alerts</span>
            <Input type="search" placeholder="Search alerts…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label>
            <span className="sr-only">Severity</span>
            <Select value={sev} onChange={(e) => setSev(e.target.value)}>
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="advisory">Advisory</option>
              <option value="info">Information</option>
            </Select>
          </label>
        </div>
        <div className="space-y-3 p-3 pt-0">
          {list.length === 0 ? (
            <EmptyState title="No alerts match" body="Change the tab, search or severity." />
          ) : (
            list.map((a) => <OfficialAlertCard key={a.id} alert={a} href={`/citizen/alerts/${a.id}`} compact />)
          )}
        </div>
      </Card>
    </div>
  );
}
