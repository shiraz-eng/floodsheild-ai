"use client";
import { orgName, areaName } from "@/components/shared/domain";
import { Card, CardHeader, PageHeader, StatusTag, Tag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { Distribution, Need } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function Relief() {
  const needs = useProto((s) => s.data.needs.filter((n) => n.type === "relief" || n.verification === "verified"));
  const dist = useProto((s) => s.data.distributions);
  const allNeeds = useProto((s) => s.data.needs);
  const nCols: Column<Need>[] = [
    {
      key: "id",
      header: "Need",
      sort: (r) => r.id,
      cell: (r) => (
        <>
          <div className="font-semibold">{r.title}</div>
          <div className="text-xs text-fs-muted">
            {r.id} · {areaName(r.areaId)}
          </div>
        </>
      ),
    },
    { key: "type", header: "Type", hideOnMobile: true, cell: (r) => <span className="capitalize">{r.type}</span> },
    { key: "v", header: "Verification", cell: (r) => <StatusTag status={r.verification} /> },
    { key: "a", header: "Fulfillment", cell: (r) => <StatusTag status={r.assistance} /> },
  ];
  const dCols: Column<Distribution>[] = [
    { key: "id", header: "Distribution", sort: (r) => r.id, cell: (r) => r.id },
    {
      key: "trace",
      header: "Traceability: pledge → need → delivery",
      cell: (r) => (
        <span className="text-sm">
          {r.pledgeLabel ?? <Tag tone="neutral">No pledge linked</Tag>} →{" "}
          <strong>{allNeeds.find((n) => n.id === r.needId)?.title ?? r.needId}</strong> → <StatusTag status={r.status} />
        </span>
      ),
    },
    { key: "q", header: "Allocated", hideOnMobile: true, cell: (r) => r.quantity },
    { key: "org", header: "Organization", hideOnMobile: true, cell: (r) => orgName(r.orgId) },
    { key: "up", header: "Updated", sort: (r) => r.updatedAt, hideOnMobile: true, cell: (r) => fmtDateTime(r.updatedAt) },
  ];
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Relief Distribution"
        subtitle="Verified needs and the distributions that fulfil them. Pledges are simulated; no payments are processed."
      />
      <Card>
        <CardHeader title="Needs" />
        <DataTable
          rows={needs}
          columns={nCols}
          rowKey={(r) => r.id}
          caption="Needs"
          searchLabel="Search needs"
          searchText={(r) => `${r.title} ${r.id}`}
          pageSize={6}
        />
      </Card>
      <Card>
        <CardHeader title="Distribution records" />
        <DataTable
          rows={dist}
          columns={dCols}
          rowKey={(r) => r.id}
          caption="Distributions"
          pageSize={6}
          filters={[
            {
              key: "st",
              label: "Fulfillment",
              options: ["planned", "in_transit", "delivered"].map((v) => ({ value: v, label: v.replace("_", " ") })),
              test: (r, v) => r.status === v,
            },
          ]}
        />
      </Card>
    </div>
  );
}
