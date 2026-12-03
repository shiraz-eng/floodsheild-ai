"use client";
import { Paperclip } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { areaName, UserReportLabel } from "@/components/shared/domain";
import { Card, PageHeader, SeverityTag, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Tabs } from "@/components/ui/overlay";
import type { HelpRequest } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

const TABS = [
  { value: "pending", label: "Pending", test: (r: HelpRequest) => r.status === "received" },
  { value: "review", label: "In review", test: (r: HelpRequest) => r.status === "under_review" },
  { value: "verified", label: "Verified", test: (r: HelpRequest) => r.verification === "verified" },
  { value: "rejected", label: "Rejected", test: (r: HelpRequest) => r.status === "rejected" },
];

export default function Reports() {
  const reqs = useProto((s) => s.data.requests);
  const [tab, setTab] = useState("pending");
  const rows = reqs.filter(TABS.find((t) => t.value === tab)!.test);
  const cols: Column<HelpRequest>[] = [
    {
      key: "id",
      header: "Report",
      sort: (r) => r.id,
      cell: (r) => (
        <>
          <Link href={`/government/reports/${r.id}`} className="font-semibold text-fs-action hover:underline">
            {r.id}
          </Link>
          <div className="text-xs text-fs-muted">{r.category}</div>
        </>
      ),
    },
    {
      key: "area",
      header: "Area / location",
      sort: (r) => r.areaId,
      cell: (r) => (
        <>
          <div>{areaName(r.areaId)}</div>
          <div className="text-xs text-fs-muted">{r.location}</div>
        </>
      ),
    },
    {
      key: "prio",
      header: "Priority",
      sort: (r) => ({ high: 0, medium: 1, low: 2 })[r.priority],
      cell: (r) => <SeverityTag level={r.priority} />,
    },
    { key: "st", header: "Status", cell: (r) => <StatusTag status={r.status} /> },
    {
      key: "ev",
      header: "Evidence",
      hideOnMobile: true,
      cell: (r) =>
        r.evidence ? (
          <span className="inline-flex items-center gap-1 text-xs">
            <Paperclip aria-hidden className="size-3" />
            Attached
          </span>
        ) : (
          <span className="text-xs text-fs-muted">None (deferred)</span>
        ),
    },
    { key: "at", header: "Submitted", sort: (r) => r.createdAt, hideOnMobile: true, cell: (r) => fmtDateTime(r.createdAt) },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Report Verification"
        subtitle="Review citizen-submitted reports. Reports are unverified user input until an authorized person verifies them."
        actions={<UserReportLabel>User-submitted content</UserReportLabel>}
      />
      <Card>
        <Tabs
          label="Report queue"
          value={tab}
          onValueChange={setTab}
          tabs={TABS.map((t) => ({ value: t.value, label: t.label, count: reqs.filter(t.test).length }))}
        />
        <DataTable
          key={tab}
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption={`${tab} reports`}
          searchLabel="Search reports"
          searchText={(r) => `${r.id} ${r.category} ${r.location} ${r.description}`}
          pageSize={8}
          filters={[
            {
              key: "prio",
              label: "Priority",
              options: ["high", "medium", "low"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.priority === v,
            },
            {
              key: "area",
              label: "Area",
              options: ["a-riverside", "a-zoneb", "a-north", "a-central"].map((v) => ({ value: v, label: areaName(v) })),
              test: (r, v) => r.areaId === v,
            },
            {
              key: "ev",
              label: "Evidence",
              options: [
                { value: "yes", label: "Attached" },
                { value: "no", label: "None" },
              ],
              test: (r, v) => (v === "yes") === r.evidence,
            },
          ]}
          emptyTitle="Nothing in this queue"
        />
      </Card>
    </div>
  );
}
