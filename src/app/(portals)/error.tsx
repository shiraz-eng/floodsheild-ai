"use client";
import { ErrorState } from "@/components/feedback/states";

/** Route-level error boundary for all portals. Shows a safe message only; details are never rendered. */
export default function PortalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex-1 p-6">
      <ErrorState
        title="This page could not load"
        body="Something went wrong while loading this screen. You can try again; if it keeps failing, use the navigation to continue."
        onRetry={reset}
      />
    </main>
  );
}
