"use client";
import { useState } from "react";
import { orgName } from "@/components/shared/domain";
import { Card, PageHeader, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/overlay";
import type { Resource } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function Resources() {
  const rows = useProto((s) => s.data.resources);
  const [sel, setSel] = useState<Resource | null>(null);
  const cols: Column<Resource>[] = [
    {
      key: "label",
      header: "Resource",
      sort: (r) => r.label,
      cell: (r) => (
        <button type="button" onClick={() => setSel(r)} className="min-h-9 text-left font-semibold text-fs-action hover:underline">
          {r.label}
        </button>
      ),
    },
    { key: "kind", header: "Category", sort: (r) => r.kind, hideOnMobile: true, cell: (r) => <span className="capitalize">{r.kind}</span> },
    { key: "org", header: "Owner", sort: (r) => r.orgId, hideOnMobile: true, cell: (r) => orgName(r.orgId) },
    { key: "total", header: "Total", sort: (r) => r.total, cell: (r) => <span className="tabular-nums">{r.total}</span> },
    { key: "alloc", header: "Allocated", sort: (r) => r.allocated, cell: (r) => <span className="tabular-nums">{r.allocated}</span> },
    {
      key: "free",
      header: "Available",
      sort: (r) => r.total - r.allocated,
      cell: (r) => <span className="font-semibold tabular-nums">{r.total - r.allocated}</span>,
    },
    { key: "st", header: "Status", cell: (r) => <StatusTag status={r.status} /> },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Resource Management"
        subtitle="Inventory of equipment and teams shared by participating organizations. Quantities are simulated."
      />
      <Card>
        <DataTable
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Resource inventory"
          searchLabel="Search resources"
          searchText={(r) => `${r.label} ${orgName(r.orgId)}`}
          filters={[
            {
              key: "kind",
              label: "Category",
              options: ["vehicle", "supply", "volunteer"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.kind === v,
            },
            {
              key: "st",
              label: "Availability",
              options: ["available", "deployed", "unavailable"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.status === v,
            },
          ]}
        />
      </Card>
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)} side="right" title={sel?.label ?? ""} description="Allocation history">
        {sel && (
          <>
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-fs-muted">Total</dt>
                <dd className="font-semibold">{sel.total}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Allocated</dt>
                <dd className="font-semibold">{sel.allocated}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Free</dt>
                <dd className="font-semibold">{sel.total - sel.allocated}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-fs-muted">Owner: {orgName(sel.orgId)}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {sel.history.length === 0 ? (
                <li className="text-fs-muted">No allocations recorded.</li>
              ) : (
                sel.history.map((h, i) => (
                  <li key={i} className="rounded-fs-md border border-fs-border p-2">
                    <div className="text-xs text-fs-muted">{fmtDateTime(h.at)}</div>
                    {h.note}
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </Dialog>
    </div>
  );
}
