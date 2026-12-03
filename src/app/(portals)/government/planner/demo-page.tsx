"use client";
import { PlannerPanel } from "@/features/ai-planner/planner-panel";
import { PageHeader } from "@/components/ui/core";

export default function GovPlanner() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="AI Flood Action Planner"
        subtitle="Operational decision support. Suggestions need evidence review and human authorization before any action."
      />
      <PlannerPanel portal="government" />
    </div>
  );
}
