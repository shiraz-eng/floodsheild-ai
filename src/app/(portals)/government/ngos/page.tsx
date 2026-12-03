"use client";
import { useState } from "react";
import { teamName } from "@/components/shared/domain";
import { Card, CardHeader, PageHeader, StatusTag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/overlay";
import type { Organization } from "@/types/domain";
import { useProto } from "@/data/demo/store";

export default function Ngos() {
  const d = useProto((s) => s.data);
  const [sel, setSel] = useState<Organization | null>(null);
  const cols: Column<Organization>[] = [
    {
      key: "name",
      header: "Organization",
      sort: (r) => r.name,
      cell: (r) => (
        <button type="button" className="min-h-9 text-left font-semibold text-fs-action hover:underline" onClick={() => setSel(r)}>
          {r.name}
        </button>
      ),
    },
    { key: "kind", header: "Type", hideOnMobile: true, cell: (r) => <span className="capitalize">{r.kind.replace("_", " ")}</span> },
    { key: "teams", header: "Teams", sort: (r) => r.teams, cell: (r) => r.teams },
    { key: "ops", header: "Active operations", sort: (r) => r.activeOperations, cell: (r) => r.activeOperations },
    { key: "st", header: "Coordination status", cell: (r) => <StatusTag status={r.status} /> },
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="NGO Coordination"
        subtitle="Authorized organizations, their teams and current operations. Only organizations onboarded by an administrator appear here."
      />
      <Card>
        <DataTable
          rows={d.orgs}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Organizations"
          searchLabel="Search organizations"
          searchText={(r) => r.name}
        />
      </Card>
      <Card>
        <CardHeader title="Teams" />
        <ul className="divide-y divide-fs-border">
          {d.teams.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                <span className="font-medium">{teamName(t.id)}</span>{" "}
                <span className="text-fs-muted">
                  · {t.members} members · {d.orgs.find((o) => o.id === t.orgId)?.name}
                </span>
              </span>
              <StatusTag status={t.available ? "available" : "engaged"} />
            </li>
          ))}
        </ul>
      </Card>
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)} side="right" title={sel?.name ?? ""} description="Organization details">
        {sel && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-fs-muted">Type</dt>
              <dd className="font-medium capitalize">{sel.kind.replace("_", " ")}</dd>
            </div>
            <div>
              <dt className="text-xs text-fs-muted">Contact</dt>
              <dd className="font-medium">{sel.contact}</dd>
            </div>
            <div>
              <dt className="text-xs text-fs-muted">Assigned operations</dt>
              <dd className="font-medium">
                {d.assignments
                  .filter((a) => d.teams.find((t) => t.id === a.teamId)?.orgId === sel.id)
                  .map((a) => a.id)
                  .join(", ") || "None"}
              </dd>
            </div>
          </dl>
        )}
      </Dialog>
    </div>
  );
}
