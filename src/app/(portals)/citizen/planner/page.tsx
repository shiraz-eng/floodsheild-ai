import { PageHeader } from "@/components/ui/core";
import { LivePlanner } from "@/features/ai-planner/live-planner";
import { Switch } from "@/features/live/shell";
import Demo from "./demo-page";

export default function Page() {
  return (
    <Switch demo={<Demo />}>
      <div className="mx-auto max-w-6xl">
        <PageHeader
          title="AI Flood Action Planner"
          subtitle="Situation overview and suggested next steps. Advisory only; follow official alerts."
        />
        <LivePlanner audience="citizen" />
      </div>
    </Switch>
  );
}
