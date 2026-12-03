import { Card, PageHeader } from "@/components/ui/core";
import { SimulatedMark } from "@/components/feedback/states";
import { Switch } from "@/features/live/shell";
import { fmtDateTime } from "@/lib/utilities/format";
import { listAudit } from "@/services/production/insights";
import Demo from "./demo-page";

async function Real() {
  const rows = await listAudit();
  return (
    <div className="mx-auto max-w-4xl space-y-2">
      <PageHeader title="Audit log" subtitle="Records contain ids, roles and statuses only; no personal details. Newest first." />
      {rows.length === 0 ? <Card className="p-4 text-sm">No audit events.</Card> : null}
      {rows.map((r) => (
        <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
          <span>
            <strong>{r.action}</strong> · {r.entityType}
            {r.entityId ? ` ${r.entityId.slice(0, 8)}` : ""}
          </span>
          <span className="text-xs text-fs-muted">
            {fmtDateTime(r.createdAt)} {r.simulated ? <SimulatedMark /> : null}
          </span>
        </Card>
      ))}
    </div>
  );
}
export default function Page() {
  return (
    <Switch demo={<Demo />}>
      <Real />
    </Switch>
  );
}
