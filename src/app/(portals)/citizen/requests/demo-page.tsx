"use client";
import Link from "next/link";
import { useMemo } from "react";
import { areaName } from "@/components/shared/domain";
import { Card, LinkButton, PageHeader, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { SYNC_LABEL, SyncBadge } from "@/components/feedback/states";
import { DEMO_CITIZEN_ID } from "@/data/demo/scenario";
import type { SyncState } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

interface Row {
  key: string;
  id: string;
  category: string;
  area: string;
  at: string;
  status: string;
  sync: SyncState;
  href: string;
}

export default function MyRequests() {
  const requests = useProto((s) => s.data.requests.filter((r) => r.ownerId === DEMO_CITIZEN_ID));
  const outbox = useProto((s) => s.outbox.filter((o) => o.kind === "help" && o.state !== "received"));
  const rows: Row[] = useMemo(
    () => [
      ...outbox.map((o): Row => ({
        key: o.id,
        id: "Not yet received",
        category: o.title,
        area: "—",
        at: o.savedAt,
        status: "not_received",
        sync: o.state,
        href: "/citizen/offline",
      })),
      ...requests.map((r): Row => ({
        key: r.id,
        id: r.id,
        category: r.category,
        area: areaName(r.areaId),
        at: r.createdAt,
        status: r.status,
        sync: r.sync,
        href: `/citizen/requests/${r.id}`,
      })),
    ],
    [requests, outbox],
  );

  const columns: Column<Row>[] = [
    {
      key: "id",
      header: "Request",
      sort: (r) => r.id,
      cell: (r) => (
        <Link href={r.href} className="font-semibold text-fs-action hover:underline">
          {r.id}
        </Link>
      ),
    },
    {
      key: "cat",
      header: "Details",
      sort: (r) => r.category,
      cell: (r) => (
        <>
          <div className="font-medium">{r.category}</div>
          <div className="text-xs text-fs-muted">{r.area}</div>
        </>
      ),
    },
    { key: "at", header: "Submitted", sort: (r) => r.at, hideOnMobile: true, cell: (r) => fmtDateTime(r.at) },
    {
      key: "status",
      header: "Response status",
      cell: (r) =>
        r.status === "not_received" ? <span className="text-xs text-fs-muted">Awaiting server</span> : <StatusTag status={r.status} />,
    },
    { key: "sync", header: "Delivery", cell: (r) => <SyncBadge state={r.sync} /> },
  ];
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="My Requests"
        subtitle="Track the status of your assistance requests. Delivery status shows whether the server has confirmed receipt."
        actions={<LinkButton href="/citizen/help">New request</LinkButton>}
      />
      <Card>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(r) => r.key}
          caption="My help requests"
          searchLabel="Search requests"
          searchText={(r) => `${r.id} ${r.category} ${r.area}`}
          filters={[
            {
              key: "status",
              label: "Response status",
              options: ["received", "under_review", "verified", "assigned", "resolved", "rejected", "not_received"].map((v) => ({
                value: v,
                label: v.replace("_", " "),
              })),
              test: (r, v) => r.status === v,
            },
            {
              key: "sync",
              label: "Delivery",
              options: (Object.keys(SYNC_LABEL) as SyncState[]).map((v) => ({ value: v, label: SYNC_LABEL[v].label })),
              test: (r, v) => r.sync === v,
            },
          ]}
        />
      </Card>
    </div>
  );
}
