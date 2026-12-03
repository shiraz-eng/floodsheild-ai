import { Card, Kpi, PageHeader } from "@/components/ui/core";
import { Switch } from "@/features/live/shell";
import { getMetrics } from "@/services/production/insights";
import Demo from "./demo-page";

const total = (m: Record<string, number>) => Object.values(m).reduce((a, b) => a + b, 0);
const rows = (m: Record<string, number>) =>
  Object.entries(m)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
    .join(" · ") || "none";

async function Real() {
  const m = await getMetrics();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Analytics"
        subtitle="Counts computed from the records you are authorized to see. They describe the data in the system, not the real-world situation; records marked simulated are scenario data."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi value={total(m.requestsByStatus)} label="Help requests" />
        <Kpi value={total(m.assignmentsByStatus)} label="Assignments" />
        <Kpi
          value={`${m.shelters.occupancy}/${m.shelters.capacity}`}
          label={`Shelter occupancy (${m.shelters.verified}/${m.shelters.total} verified)`}
        />
      </div>
      <Card className="space-y-1 p-4 text-sm">
        <p>
          <strong>Requests by status:</strong> {rows(m.requestsByStatus)}
        </p>
        <p>
          <strong>Assignments by status:</strong> {rows(m.assignmentsByStatus)}
        </p>
        <p>
          <strong>Needs:</strong> {m.needs.total} · required {m.needs.required} · pledged (committed) {m.needs.pledged} · delivered
          (confirmed) {m.needs.delivered}
        </p>
      </Card>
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
