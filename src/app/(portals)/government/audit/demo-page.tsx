"use client";
import { Card, PageHeader } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { AuditEvent } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export default function Audit() {
  const rows = useProto((s) => s.data.audit);
  const actions = [...new Set(rows.map((r) => r.action.split(".")[0]))];
  const cols: Column<AuditEvent>[] = [
    {
      key: "at",
      header: "Time",
      sort: (r) => r.at,
      cell: (r) => <span className="whitespace-nowrap tabular-nums">{fmtDateTime(r.at)}</span>,
    },
    { key: "actor", header: "Actor", sort: (r) => r.actor, cell: (r) => r.actor },
    {
      key: "action",
      header: "Action",
      sort: (r) => r.action,
      cell: (r) => <code className="rounded-fs-sm bg-fs-bg px-1.5 py-0.5 text-xs">{r.action}</code>,
    },
    { key: "entity", header: "Entity", sort: (r) => r.entity, cell: (r) => r.entity },
    { key: "detail", header: "Detail", hideOnMobile: true, cell: (r) => r.detail },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable record of sensitive actions (verification, publishing, assignments). Contact details and free-text descriptions are never logged. Read access: government only."
      />
      <Card>
        <DataTable
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Audit events"
          searchLabel="Search audit log"
          searchText={(r) => `${r.actor} ${r.action} ${r.entity} ${r.detail}`}
          pageSize={10}
          filters={[
            {
              key: "table",
              label: "Record type",
              options: actions.map((v) => ({ value: v, label: v })),
              test: (r, v) => r.action.startsWith(`${v}.`),
            },
          ]}
        />
      </Card>
    </div>
  );
}
