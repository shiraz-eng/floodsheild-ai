import { PageHeader } from "@/components/ui/core";
import { LivePlanner } from "@/features/ai-planner/live-planner";
import { Switch } from "@/features/live/shell";
import Demo from "./demo-page";

export default function Page() {
  return (
    <Switch demo={<Demo />}>
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="AI Flood Action Planner"
          subtitle="Operational decision support. Suggestions need evidence review and human authorization before any action."
        />
        <LivePlanner audience="government" />
      </div>
    </Switch>
  );
}
