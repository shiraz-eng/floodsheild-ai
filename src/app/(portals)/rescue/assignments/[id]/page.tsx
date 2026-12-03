import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { Button, Card, PageHeader, StatusTag, Textarea } from "@/components/ui/core";
import { RequestDetail } from "@/features/live/request-views";
import { fmtDateTime } from "@/lib/utilities/format";
import { getAssignment } from "@/services/production/assignments";
import { getRequest } from "@/services/production/requests";
import { addFieldReportAction, updateAssignmentAction } from "../../actions";

const NEXT: Record<string, { status: string; label: string }[]> = {
  proposed: [
    { status: "accepted", label: "Accept" },
    { status: "declined", label: "Decline" },
  ],
  accepted: [{ status: "en_route", label: "Mark en route" }],
  en_route: [{ status: "completed", label: "Mark completed" }],
};

async function Inner({
  params,
  searchParams,
}: {
  params: PageProps<"/rescue/assignments/[id]">["params"];
  searchParams: PageProps<"/rescue/assignments/[id]">["searchParams"];
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const a = await getAssignment(id);
  if (!a) notFound();
  const { assignment, reports } = a;
  const accepted = assignment.status !== "proposed" && assignment.status !== "declined";
  const req = accepted ? await getRequest(assignment.helpRequestId) : null; // RLS allows this only after acceptance
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title={assignment.requestSummary ?? "Assignment"}
        subtitle={`Priority ${assignment.priority} · assigned ${fmtDateTime(assignment.createdAt)}`}
      />
      {typeof error === "string" ? (
        <Banner tone="critical" title="Not completed">
          {error}
        </Banner>
      ) : null}
      <Card className="space-y-2 p-4">
        <StatusTag status={assignment.status} />
        <p className="text-sm">
          <strong>Instructions from the coordinator:</strong> {assignment.instructions}
        </p>
        {(NEXT[assignment.status] ?? []).length ? (
          <form action={updateAssignmentAction} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <Textarea name="note" rows={2} maxLength={500} placeholder="Optional note" aria-label="Note" />
            <div className="flex gap-2">
              {NEXT[assignment.status].map((n) => (
                <Button
                  key={n.status}
                  type="submit"
                  name="status"
                  value={n.status}
                  variant={n.status === "declined" ? "secondary" : "primary"}
                >
                  {n.label}
                </Button>
              ))}
            </div>
          </form>
        ) : null}
      </Card>
      {req ? (
        <RequestDetail {...req} />
      ) : (
        <Card className="p-4 text-sm">Request details and contact information are shared after you accept the assignment.</Card>
      )}
      {accepted ? (
        <Card className="space-y-2 p-4">
          <h2 className="text-sm font-semibold">Field reports</h2>
          {reports.map((r) => (
            <p key={r.id} className="text-sm">
              {fmtDateTime(r.createdAt)} — {r.observation}
            </p>
          ))}
          <form action={addFieldReportAction} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <Textarea name="observation" rows={3} maxLength={1000} aria-label="Field observation" />
            <Button type="submit" variant="secondary">
              Add field report
            </Button>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
export default function Page(props: PageProps<"/rescue/assignments/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
