import Link from "next/link";
import { Suspense } from "react";
import { Banner } from "@/components/feedback/states";
import { requireSignedIn } from "@/lib/auth/authorize";
import { ROLE_INFO } from "@/lib/roles";

export const metadata = { title: "Access denied" };

const REASONS: Record<string, string> = {
  suspended: "Your account is suspended. Contact your organization coordinator.",
  revoked: "Your access was revoked.",
  rejected: "Your access request was not approved.",
  no_membership: "Your account has no active organization membership.",
  no_profile: "Your account setup is incomplete.",
  wrong_portal: "Your account does not have access to that portal.",
};

export default function DeniedPage({ searchParams }: PageProps<"/account/denied">) {
  return (
    <Suspense fallback={null}>
      <Inner searchParams={searchParams} />
    </Suspense>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/account/denied">["searchParams"] }) {
  const user = await requireSignedIn();
  const sp = await searchParams;
  const r = Array.isArray(sp.reason) ? sp.reason[0] : sp.reason;
  const text = (r && REASONS[r]) || "You do not have access to that page.";
  const home = user.role ? `/${ROLE_INFO[user.role].path}` : null;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Access denied</h1>
      <Banner tone="critical" title={text}>
        No data from that area was shown. This is enforced on the server, not by hiding links.
      </Banner>
      <p className="flex flex-wrap gap-4 text-sm">
        {home && (
          <Link href={home} className="font-medium text-fs-action underline">
            Go to my portal
          </Link>
        )}
        <Link href="/account" className="font-medium text-fs-action underline">
          My account
        </Link>
      </p>
    </div>
  );
}
