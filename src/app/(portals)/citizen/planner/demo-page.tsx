"use client";
import { PlannerPanel } from "@/features/ai-planner/planner-panel";
import { PageHeader } from "@/components/ui/core";

export default function CitizenPlanner() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="AI Flood Action Planner"
        subtitle="Situation overview and suggested next steps. Advisory only; follow official alerts."
      />
      <PlannerPanel portal="citizen" />
    </div>
  );
}
