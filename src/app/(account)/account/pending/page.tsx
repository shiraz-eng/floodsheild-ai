import Link from "next/link";
import { Banner } from "@/components/feedback/states";

export const metadata = { title: "Approval pending" };

// Informational. Access is decided by the server on every request; visiting this page grants nothing.
export default function PendingPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Approval pending</h1>
      <Banner tone="warning" title="Your account is waiting for approval">
        You cannot use the portals until an authorized person approves your access. You will be able to sign in again after approval.
      </Banner>
      <p className="text-sm">
        <Link href="/account" className="font-medium text-fs-action underline">
          View my account
        </Link>
      </p>
    </div>
  );
}
