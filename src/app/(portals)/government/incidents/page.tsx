import { Button, Card, PageHeader, Select, StatusTag, Textarea } from "@/components/ui/core";
import { SimulatedMark } from "@/components/feedback/states";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { getActiveIncident } from "@/services/production/incidents";
import { updateIncidentAction } from "../../ops-actions";
import Demo from "./demo-page";

async function Real({ searchParams }: { searchParams: PageProps<"/government/incidents">["searchParams"] }) {
  const { error } = await searchParams;
  const i = await getActiveIncident();
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <PageHeader title="Incident" subtitle="One active incident at a time (MVP)." />
      <ErrorBanner error={error} />
      {!i ? (
        <Card className="p-4 text-sm">There is no active incident.</Card>
      ) : (
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{i.name}</strong>
            <StatusTag status={i.status} />
            {i.simulated ? <SimulatedMark /> : null}
          </div>
          <form action={updateIncidentAction} className="space-y-3">
            <input type="hidden" name="id" value={i.id} />
            <input type="hidden" name="back" value="/government/incidents" />
            <label className="block text-sm">
              Severity
              <Select name="severity" defaultValue={i.severity}>
                <option>low</option>
                <option>moderate</option>
                <option>high</option>
              </Select>
            </label>
            <label className="block text-sm">
              Summary
              <Textarea name="summary" rows={4} maxLength={1000} defaultValue={i.summary ?? ""} />
            </label>
            <Button type="submit">Save</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
export default function Page(props: PageProps<"/government/incidents">) {
  return (
    <Switch demo={<Demo />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
