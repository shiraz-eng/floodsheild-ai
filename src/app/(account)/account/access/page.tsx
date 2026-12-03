import { Suspense } from "react";
import { withdrawAccessRequest } from "@/app/(auth)/actions";
import { Skeleton } from "@/components/feedback/states";
import { Button, Card, CardHeader, StatusTag } from "@/components/ui/core";
import { AccessRequestForm } from "@/features/auth/forms";
import { requireSignedIn } from "@/lib/auth/authorize";
import { fmtDateTime } from "@/lib/utilities/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Staff access" };

export default function AccessPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner />
    </Suspense>
  );
}

async function Inner() {
  const user = await requireSignedIn();
  const supabase = await createClient();
  const { data: reqs } = await supabase
    .from("access_requests")
    .select("id, requested_role, organization_name, status, created_at, decision_note")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const canRequest = user.access === "granted" && (user.role === "citizen" || user.role === "donor");
  const { data: orgs } = canRequest ? await supabase.rpc("list_requestable_organizations") : { data: [] };
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Staff access</h1>
      <p className="text-sm text-fs-muted">
        Government and Rescue/NGO access is granted only after an authorized coordinator approves a request. Requesting access never changes
        your current access.
      </p>
      <Card>
        <CardHeader title="Your requests" />
        <ul className="divide-y divide-fs-border">
          {(reqs ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-fs-muted">No requests yet.</li>}
          {(reqs ?? []).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                <span className="font-medium">{r.organization_name}</span>{" "}
                <span className="text-fs-muted">
                  · {r.requested_role === "government" ? "Government" : "Rescue/NGO"} · {fmtDateTime(r.created_at)}
                </span>
                {r.decision_note && <span className="block text-xs text-fs-muted">Note: {r.decision_note}</span>}
              </span>
              <span className="flex items-center gap-2">
                <StatusTag
                  status={
                    r.status === "pending"
                      ? "under_review"
                      : r.status === "approved"
                        ? "verified"
                        : r.status === "rejected"
                          ? "rejected"
                          : "closed"
                  }
                />
                {r.status === "pending" && (
                  <form action={withdrawAccessRequest}>
                    <input type="hidden" name="id" value={r.id} />
                    <Button type="submit" variant="secondary" className="min-h-9">
                      Withdraw
                    </Button>
                  </form>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      {canRequest ? (
        <Card>
          <CardHeader title="Request access" />
          <div className="p-4">
            <AccessRequestForm orgs={(orgs ?? []) as { id: string; name: string; kind: string }[]} />
          </div>
        </Card>
      ) : (
        <p className="text-sm text-fs-muted">Staff accounts cannot file new requests.</p>
      )}
    </div>
  );
}
