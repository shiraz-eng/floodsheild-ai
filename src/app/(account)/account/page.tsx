import Link from "next/link";
import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { Card, CardHeader, LinkButton, StatusTag } from "@/components/ui/core";
import { DisplayNameForm } from "@/features/auth/forms";
import { requireSignedIn } from "@/lib/auth/authorize";
import { ROLE_INFO } from "@/lib/roles";

export const metadata = { title: "Account & security" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner searchParams={searchParams} />
    </Suspense>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const user = await requireSignedIn();
  const sp = await searchParams;
  const changed = (Array.isArray(sp.password) ? sp.password[0] : sp.password) === "changed";
  const portal = user.role ? `/${ROLE_INFO[user.role].path}` : null;
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Account &amp; security</h1>
      {changed && <Banner tone="info" live title="Your password was changed." />}
      <Card>
        <CardHeader
          title="Your account"
          action={<StatusTag status={user.accountStatus === "approved" ? "active" : user.accountStatus} />}
        />
        <dl className="grid gap-3 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-fs-muted">Email</dt>
            <dd className="font-medium">{user.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-fs-muted">Role (verified on the server)</dt>
            <dd className="font-medium">
              {ROLE_INFO[user.storedRole].label}
              {user.access !== "granted" && " (not active)"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-fs-muted">Organizations</dt>
            <dd className="font-medium">
              {user.orgs.length === 0 ? "None" : user.orgs.map((o) => `${o.name ?? "Organization"} (${o.orgRole}, ${o.status})`).join("; ")}
            </dd>
          </div>
        </dl>
        {portal && (
          <div className="border-t border-fs-border p-4">
            <LinkButton href={portal}>Open my portal</LinkButton>
          </div>
        )}
      </Card>
      <Card>
        <CardHeader title="Profile" />
        <div className="p-4">
          <DisplayNameForm current={user.displayName} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Security" />
        <div className="space-y-2 p-4 text-sm">
          <p>Change your password by requesting a reset link to your email.</p>
          <Link href="/forgot-password" className="font-medium text-fs-action underline">
            Send a password reset link
          </Link>
          <p className="text-xs text-fs-muted">
            Your role cannot be changed here. Staff access is granted only through an approved request.
          </p>
        </div>
      </Card>
      {(user.role === "citizen" || user.role === "donor") && (
        <Card>
          <CardHeader title="Staff access" />
          <div className="p-4 text-sm">
            <Link href="/account/access" className="font-medium text-fs-action underline">
              Request or review access for a government or responder organization
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
