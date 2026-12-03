import Link from "next/link";
import { EmptyState } from "@/components/feedback/states";

export default function PortalNotFound() {
  return (
    <main className="flex-1 p-6">
      <EmptyState
        title="Page not found"
        body="This page does not exist or is not part of the current build."
        action={
          <Link href="/" className="text-sm font-semibold text-fs-action underline">
            Back to portals
          </Link>
        }
      />
    </main>
  );
}
