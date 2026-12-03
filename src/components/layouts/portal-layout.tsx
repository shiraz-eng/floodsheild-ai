import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/layouts/portal-shell";
import { Skeleton } from "@/components/feedback/states";
import { requirePortalAccess } from "@/lib/auth/authorize";
import { isDemoMode } from "@/lib/config/env";
import { PORTAL_INFO, type Portal } from "@/lib/routes";
import { ROLE_INFO } from "@/lib/roles";

const fallback = (
  <div className="p-6">
    <Skeleton className="h-8 w-64" />
  </div>
);

/**
 * Shared layout for all four portals.
 *  - Real mode (default, NEXT_PUBLIC_DEMO_MODE unset): server-side session + account status + role/portal match are required
 *    before anything renders (requirePortalAccess redirects otherwise). Hidden navigation is never the control.
 *  - Demo mode (explicit build flag): synthetic data and a demo identity; it grants no real permission and uses no real session.
 */
export function PortalLayout({ portal, children }: { portal: Portal; children: ReactNode }) {
  if (isDemoMode()) {
    return (
      <Suspense fallback={fallback}>
        <PortalShell portal={portal}>{children}</PortalShell>
      </Suspense>
    );
  }
  return (
    <Suspense fallback={fallback}>
      <RealPortal portal={portal}>{children}</RealPortal>
    </Suspense>
  );
}

async function RealPortal({ portal, children }: { portal: Portal; children: ReactNode }) {
  const { user } = await requirePortalAccess(portal);
  const org = user.orgs.find((o) => o.status === "active");
  return (
    <PortalShell
      portal={portal}
      identity={{
        displayName: user.displayName,
        roleLabel: `${ROLE_INFO[user.role].label} (${PORTAL_INFO[portal].label})`,
        organization: org?.name ?? null,
      }}
    >
      {children}
    </PortalShell>
  );
}
