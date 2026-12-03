import { Suspense } from "react";
import { Banner, EmptyState, Skeleton } from "@/components/feedback/states";
import { Card, CardHeader, PageHeader } from "@/components/ui/core";
import { DecisionForm } from "@/features/auth/forms";
import { getSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/config/env";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/utilities/format";

export const metadata = { title: "Access approvals" };

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner />
    </Suspense>
  );
}

async function Inner() {
  if (isDemoMode()) {
    return <EmptyState title="Requires real sign-in" body="Access approvals use real accounts and are not part of the simulated demo." />;
  }
  const s = await getSession();
  // The portal layout already requires an approved government account; approving further requires an active coordinator membership.
  if (!s.user?.isCoordinator) {
    return <EmptyState title="Coordinator access required" body="Only an organization coordinator can review access requests." />;
  }
  const supabase = await createClient();
  // RLS limits this list to requests this coordinator may decide; the approve/reject functions re-check scope in the database.
  const { data } = await supabase
    .from("access_requests")
    .select("id, applicant_name, organization_name, requested_role, justification, created_at")
    .eq("status", "pending")
    .order("created_at");
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Access approvals"
        subtitle="Approve or reject requests for staff access. Every decision is recorded in the audit log."
      />
      <Banner tone="warning" title="Approval is a human decision">
        Verify the person and organization before approving. Approved users receive member access only, never coordinator rights.
      </Banner>
      <div className="mt-5 space-y-4">
        {(data ?? []).length === 0 && (
          <Card>
            <EmptyState title="No pending requests" />
          </Card>
        )}
        {(data ?? []).map((r) => (
          <Card key={r.id}>
            <CardHeader
              title={`${r.applicant_name} → ${r.organization_name}`}
              subtitle={`${r.requested_role === "government" ? "Government staff" : "Rescue/NGO responder"} · requested ${fmtDateTime(r.created_at)}`}
            />
            <div className="space-y-3 p-4">
              <p className="whitespace-pre-wrap text-sm">{r.justification}</p>
              <DecisionForm id={r.id} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
