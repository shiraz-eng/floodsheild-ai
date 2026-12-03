import { Card, CardHeader, PageHeader } from "@/components/ui/core";
import { Banner } from "@/components/feedback/states";
import { PORTAL_INFO, type Portal } from "@/lib/routes";
import { ROLE_INFO } from "@/lib/roles";

/** Clear deferred-feature state for portals whose screens are not built yet (Rescue/NGO, Donor). */
export function DeferredPortal({ portal }: { portal: Portal }) {
  const info = PORTAL_INFO[portal];
  const modules = ROLE_INFO[info.role].modules;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={info.label}
        subtitle="Planned for a later phase. The shell, navigation and routing are in place; no screens or data exist yet."
      />
      <Banner tone="info" title="Deferred feature">
        This portal is not part of the current build. Nothing here is live, and no actions are available.
      </Banner>
      <Card className="mt-5">
        <CardHeader title="Planned modules" subtitle="From the approved concept brief and MVP scope" />
        <ul className="list-disc space-y-1 p-4 pl-9 text-sm">
          {modules.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
