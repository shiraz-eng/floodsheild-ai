import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { Button, Card, Textarea } from "@/components/ui/core";
import { GovReportDetail } from "@/features/reports/gov-report-detail";
import { RequestDetail } from "@/features/live/request-views";
import { isDemoMode } from "@/lib/config/env";
import { getRequest } from "@/services/production/requests";
import { PRIORITIES, listAssignments, listResponderOrgs } from "@/services/production/assignments";
import { Select } from "@/components/ui/core";
import { StatusTag } from "@/components/ui/core";
import { createAssignmentAction, reviewRequestAction } from "../../actions";

async function Inner({
  params,
  searchParams,
}: {
  params: PageProps<"/government/reports/[id]">["params"];
  searchParams: PageProps<"/government/reports/[id]">["searchParams"];
}) {
  const { id } = await params;
  if (isDemoMode()) return <GovReportDetail id={id} />;
  const { error } = await searchParams;
  const r = await getRequest(id);
  if (!r) notFound();
  const assignments = await listAssignments(id);
  const orgs = r.request.status === "verified" ? await listResponderOrgs() : [];
  const open = !["verified", "rejected", "assigned", "resolved"].includes(r.request.status);
  return (
    <RequestDetail {...r}>
      {typeof error === "string" ? (
        <Banner tone="critical" title="Decision not recorded">
          {error}
        </Banner>
      ) : null}
      {open ? (
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Decision (human authorization required)</h2>
          <form action={reviewRequestAction} className="space-y-3">
            <input type="hidden" name="id" value={id} />
            <label className="block text-sm">
              Note (required to reject or ask for clarification)
              <Textarea name="note" rows={3} maxLength={500} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" name="decision" value="verify">
                Verify
              </Button>
              <Button type="submit" name="decision" value="clarify" variant="secondary">
                Ask for clarification
              </Button>
              <Button type="submit" name="decision" value="reject" variant="danger">
                Reject
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
      {assignments.length ? (
        <Card className="space-y-1 p-4">
          <h2 className="text-sm font-semibold">Assignments</h2>
          {assignments.map((a) => (
            <div key={a.id} className="flex items-center gap-2 text-sm">
              <StatusTag status={a.status} /> priority {a.priority} — {a.instructions}
            </div>
          ))}
        </Card>
      ) : null}
      {r.request.status === "verified" ? (
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Assign to a response team (human authorization required)</h2>
          <form action={createAssignmentAction} className="space-y-3">
            <input type="hidden" name="requestId" value={id} />
            <label className="block text-sm">
              Organization
              <Select name="orgId" defaultValue="">
                <option value="" disabled>
                  Choose…
                </option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block text-sm">
              Priority
              <Select name="priority" defaultValue="medium">
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </label>
            <label className="block text-sm">
              Instructions
              <Textarea name="instructions" rows={3} maxLength={1000} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="authorize" value="yes" required /> I authorize this assignment.
            </label>
            <Button type="submit">Assign</Button>
          </form>
        </Card>
      ) : null}
    </RequestDetail>
  );
}
export default function Page(props: PageProps<"/government/reports/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
