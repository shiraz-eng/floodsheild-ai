import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { isDemoMode } from "@/lib/config/env";
import { listAreas } from "@/services/production/requests";
import DemoHelp from "./demo-page";
import { HelpForm } from "./help-form";

async function Real() {
  return <HelpForm areas={await listAreas()} />;
}
export default function HelpPage() {
  if (isDemoMode()) return <DemoHelp />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real />
    </Suspense>
  );
}
