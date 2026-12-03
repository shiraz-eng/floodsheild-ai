import { DeferredPortal } from "@/components/shared/deferred-portal";
import { PageHeader } from "@/components/ui/core";
import { LivePlanner } from "@/features/ai-planner/live-planner";
import { Switch } from "@/features/live/shell";

export default function Page() {
  return (
    <Switch demo={<DeferredPortal portal="rescue" />}>
      <div className="mx-auto max-w-6xl">
        <PageHeader
          title="AI Flood Action Planner"
          subtitle="Advisory decision support from records your account may see. Authorized people make every operational decision."
        />
        <LivePlanner audience="rescue" />
      </div>
    </Switch>
  );
}
