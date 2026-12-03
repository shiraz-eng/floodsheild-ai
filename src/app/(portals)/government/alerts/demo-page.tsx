"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { areaName } from "@/components/shared/domain";
import { Card, LinkButton, PageHeader, SeverityTag, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Tabs } from "@/components/ui/overlay";
import type { FloodAlert } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function GovAlerts() {
  const alerts = useProto((s) => s.data.alerts);
  const [tab, setTab] = useState("active");
  const group = (a: FloodAlert) =>
    a.status === "draft" ? "draft" : a.status === "active" || a.status === "advisory" ? "active" : "expired";
  const rows = alerts.filter((a) => group(a) === tab);
  const cols: Column<FloodAlert>[] = [
    {
      key: "id",
      header: "Alert",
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
    { key: "sev", header: "Severity", sort: (r) => r.severity, cell: (r) => <SeverityTag level={r.severity} /> },
    { key: "st", header: "Status", cell: (r) => <StatusTag status={r.status} /> },
    { key: "src", header: "Issuing authority", hideOnMobile: true, cell: (r) => r.source },
    { key: "pub", header: "Published", sort: (r) => r.publishedAt ?? "", hideOnMobile: true, cell: (r) => fmtDateTime(r.publishedAt) },
    { key: "exp", header: "Expires", hideOnMobile: true, cell: (r) => fmtDateTime(r.expiresAt) },
  ];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Official Alerts"
        subtitle="Alerts become public only when a human authorizes publication. Publication history is kept in the audit log."
        actions={
          <LinkButton href="/government/alerts/new">
            <Plus aria-hidden className="size-4" />
            Create alert
          </LinkButton>
        }
      />
      <Card>
        <Tabs
          label="Alert status"
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "draft", label: "Drafts", count: alerts.filter((a) => group(a) === "draft").length },
            { value: "active", label: "Active", count: alerts.filter((a) => group(a) === "active").length },
            { value: "expired", label: "Expired / past", count: alerts.filter((a) => group(a) === "expired").length },
          ]}
        />
        <DataTable
          key={tab}
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption={`${tab} alerts`}
          searchLabel="Search alerts"
          searchText={(r) => `${r.title} ${r.id} ${areaName(r.areaId)}`}
          filters={[
            {
              key: "sev",
              label: "Severity",
              options: ["critical", "warning", "advisory", "info"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.severity === v,
            },
          ]}
          emptyTitle="No alerts in this group"
        />
      </Card>
      <p className="mt-3 text-xs text-fs-muted">
        Publication history: see{" "}
        <Link className="text-fs-action underline" href="/government/audit">
          Audit Logs
        </Link>
        . Severity and expiry are prototype fields not yet in the data model.
      </p>
    </div>
  );
}
