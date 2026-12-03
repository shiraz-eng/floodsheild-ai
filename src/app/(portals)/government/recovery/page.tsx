"use client";
import { useState } from "react";
import { areaName, AssistanceProgress } from "@/components/shared/domain";
import { Banner } from "@/components/feedback/states";
import { Button, Card, CardHeader, PageHeader, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { DamageReport, Need } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { advanceNeed, useProto, verifyNeed } from "@/data/demo/store";

export default function GovRecovery() {
  const damage = useProto((s) => s.data.damage);
  const needs = useProto((s) => s.data.needs.filter((n) => n.type === "recovery"));
  const [msg, setMsg] = useState<string | null>(null);
  const dCols: Column<DamageReport>[] = [
    {
      key: "id",
      header: "Damage report",
      sort: (r) => r.id,
      cell: (r) => (
        <>
          <div className="font-semibold">
            {r.id} · {r.category}
          </div>
          <div className="text-xs text-fs-muted">
            {areaName(r.areaId)} · {r.location}
          </div>
        </>
      ),
    },
    { key: "d", header: "Description", hideOnMobile: true, cell: (r) => r.description },
    { key: "at", header: "Reported", sort: (r) => r.createdAt, hideOnMobile: true, cell: (r) => fmtDateTime(r.createdAt) },
    { key: "v", header: "Verification", cell: (r) => <StatusTag status={r.verification} /> },
    { key: "n", header: "Need", cell: (r) => r.needId ?? "—" },
  ];
  const nCols: Column<Need>[] = [
    {
      key: "t",
      header: "Recovery need",
      sort: (r) => r.title,
      cell: (r) => (
        <>
          <div className="font-semibold">{r.title}</div>
          <div className="text-xs text-fs-muted">
            {r.id} · {areaName(r.areaId)}
          </div>
        </>
      ),
    },
    { key: "p", header: "Assistance progress", className: "min-w-72", cell: (r) => <AssistanceProgress status={r.assistance} /> },
    { key: "v", header: "Verification", cell: (r) => <StatusTag status={r.verification} /> },
    {
      key: "a",
      header: "Authorized updates",
      className: "min-w-48",
      cell: (r) => (
        <div className="flex flex-wrap gap-2">
          {r.verification === "unverified" && (
            <>
              <Button variant="secondary" className="min-h-9" onClick={() => verifyNeed(r.id, "verified")}>
                Verify
              </Button>
              <Button variant="secondary" className="min-h-9" onClick={() => verifyNeed(r.id, "rejected")}>
                Reject
              </Button>
            </>
          )}
          {r.assistance !== "delivered" && r.verification !== "rejected" && (
            <Button variant="secondary" className="min-h-9" onClick={() => setMsg(advanceNeed(r.id))}>
              Advance status
            </Button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title="Recovery Management"
        subtitle="Damage reports become recovery needs, are verified by government, then tracked to delivery. Verification is a government-only action."
      />
      {msg && (
        <Banner tone="warning" live title="Not allowed">
          {msg}
        </Banner>
      )}
      <Card>
        <CardHeader title="Recovery needs" subtitle="Assistance status only moves forward and needs a verified need." />
        <DataTable
          rows={needs}
          columns={nCols}
          rowKey={(r) => r.id}
          caption="Recovery needs"
          searchLabel="Search needs"
          searchText={(r) => `${r.title} ${r.id}`}
          pageSize={6}
        />
      </Card>
      <Card>
        <CardHeader title="Damage reports" />
        <DataTable
          rows={damage}
          columns={dCols}
          rowKey={(r) => r.id}
          caption="Damage reports"
          searchLabel="Search damage reports"
          searchText={(r) => `${r.id} ${r.category} ${r.location}`}
          pageSize={6}
        />
      </Card>
    </div>
  );
}
