"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { areaName } from "@/components/shared/domain";
import { Button, Card, PageHeader, SeverityTag, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { Incident } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function Incidents() {
  const rows = useProto((s) => s.data.incidents);
  const cols: Column<Incident>[] = [
    {
      key: "id",
      header: "Incident",
      sort: (r) => r.id,
      cell: (r) => (
        <Link href={`/government/incidents/${r.id}`} className="font-semibold text-fs-action hover:underline">
          {r.id}
        </Link>
      ),
    },
    {
      key: "name",
      header: "Name / areas",
      sort: (r) => r.name,
      cell: (r) => (
        <>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-fs-muted">{r.areaIds.map(areaName).join(", ")}</div>
        </>
      ),
    },
    { key: "sev", header: "Severity", sort: (r) => r.severity, cell: (r) => <SeverityTag level={r.severity} /> },
    { key: "status", header: "Status", sort: (r) => r.status, cell: (r) => <StatusTag status={r.status} /> },
    { key: "start", header: "Started", sort: (r) => r.startedAt, hideOnMobile: true, cell: (r) => fmtDateTime(r.startedAt) },
  ];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Incident Management"
        subtitle="One active incident is supported in the MVP; earlier incidents are shown for reference."
        actions={
          <Button disabled title="Deferred: the MVP supports a single active incident">
            <Plus aria-hidden className="size-4" />
            Create incident (deferred)
          </Button>
        }
      />
      <Card>
        <DataTable
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Incidents"
          searchLabel="Search incidents"
          searchText={(r) => `${r.id} ${r.name} ${r.areaIds.map(areaName).join(" ")}`}
          filters={[
            {
              key: "sev",
              label: "Severity",
              options: ["high", "moderate", "low"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.severity === v,
            },
            {
              key: "st",
              label: "Status",
              options: ["responding", "monitoring", "resolved", "active"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.status === v,
            },
          ]}
        />
      </Card>
    </div>
  );
}
