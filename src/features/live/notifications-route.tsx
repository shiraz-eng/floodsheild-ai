import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { DeferredPortal } from "@/components/shared/deferred-portal";
import { NotificationsPage } from "@/features/notifications/notifications-page";
import { isDemoMode } from "@/lib/config/env";
import type { Portal } from "@/lib/routes";
import { LiveNotifications } from "./notifications";

export function NotificationsRoute({ portal }: { portal: Portal }) {
  if (isDemoMode()) {
    if (portal === "rescue" || portal === "donor") return <DeferredPortal portal={portal} />;
    return <NotificationsPage portal={portal} />;
  }
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <LiveNotifications />
    </Suspense>
  );
}
