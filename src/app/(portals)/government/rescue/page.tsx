"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { areaName, teamName } from "@/components/shared/domain";
import { Banner } from "@/components/feedback/states";
import { Button, Card, Field, PageHeader, Select, SeverityTag, StatusTag, Textarea } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/overlay";
import type { Assignment } from "@/types/domain";
import { fmtDateTime } from "@/lib/utilities/format";
import { createAssignment, useProto } from "@/data/demo/store";

export default function Rescue() {
  const d = useProto((s) => s.data);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    requestId: "",
    teamId: "",
    priority: "high" as "high" | "medium" | "low",
    instructions: "",
    resources: "Rescue boat",
    auth: false,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);
  const eligible = d.requests.filter((r) => r.verification === "verified" && !["assigned", "resolved", "rejected"].includes(r.status));
  const teams = d.teams.filter((t) => t.available);

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.requestId) e.requestId = "Choose a verified report.";
    if (!f.teamId) e.teamId = "Choose an available team.";
    if (f.instructions.trim().length < 10) e.instructions = "Add instructions of at least 10 characters.";
    if (!f.auth) e.auth = "A human must confirm authorization before assignment.";
    setErr(e);
    if (Object.keys(e).length) return;
    const req = d.requests.find((r) => r.id === f.requestId)!;
    const id = createAssignment({
      requestId: f.requestId,
      teamId: f.teamId,
      priority: f.priority,
      instructions: f.instructions.trim(),
      resources: f.resources
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      areaId: req.areaId,
    });
    setDone(id);
    setOpen(false);
    setF({ ...f, requestId: "", teamId: "", instructions: "", auth: false });
  };

  const cols: Column<Assignment>[] = [
    {
      key: "id",
      header: "Assignment",
      sort: (r) => r.id,
      cell: (r) => (
        <Link href={`/government/rescue/${r.id}`} className="font-semibold text-fs-action hover:underline">
          {r.id}
        </Link>
      ),
    },
    {
      key: "area",
      header: "Area / report",
      sort: (r) => r.areaId,
      cell: (r) => (
        <>
          <div>{areaName(r.areaId)}</div>
          <div className="text-xs text-fs-muted">{r.requestId ?? "Operational task"}</div>
        </>
      ),
    },
    { key: "team", header: "Team", sort: (r) => r.teamId, cell: (r) => teamName(r.teamId) },
    {
      key: "prio",
      header: "Priority",
      sort: (r) => ({ high: 0, medium: 1, low: 2 })[r.priority],
      cell: (r) => <SeverityTag level={r.priority} />,
    },
    { key: "st", header: "Status", cell: (r) => <StatusTag status={r.status} /> },
    { key: "up", header: "Updated", sort: (r) => r.updatedAt, hideOnMobile: true, cell: (r) => fmtDateTime(r.updatedAt) },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Rescue Coordination"
        subtitle="Assignments are authorized by a human coordinator. The AI planner can only suggest."
        actions={
          <Button
            onClick={() => {
              setOpen(true);
              setDone(null);
            }}
          >
            <Plus aria-hidden className="size-4" />
            Create assignment
          </Button>
        }
      />
      {done && (
        <div className="mb-4">
          <Banner tone="info" live title={`Assignment ${done} created (simulated)`}>
            The team has not yet accepted. Status updates come from the team.
          </Banner>
        </div>
      )}
      <Card>
        <DataTable
          rows={d.assignments}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Rescue assignments"
          searchLabel="Search assignments"
          searchText={(r) => `${r.id} ${r.requestId} ${teamName(r.teamId)} ${areaName(r.areaId)}`}
          filters={[
            {
              key: "st",
              label: "Status",
              options: ["proposed", "accepted", "en_route", "completed", "declined"].map((v) => ({ value: v, label: v.replace("_", " ") })),
              test: (r, v) => r.status === v,
            },
            {
              key: "prio",
              label: "Priority",
              options: ["high", "medium", "low"].map((v) => ({ value: v, label: v })),
              test: (r, v) => r.priority === v,
            },
          ]}
        />
      </Card>
      <Dialog open={open} onOpenChange={setOpen} title="Create rescue assignment" description="Authorize a team for a verified report.">
        <div className="space-y-4">
          <Field label="Verified report" required error={err.requestId}>
            {(p) => (
              <Select {...p} value={f.requestId} onChange={(e) => setF({ ...f, requestId: e.target.value })}>
                <option value="">Select…</option>
                {eligible.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.category} · {areaName(r.areaId)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Available team" required error={err.teamId}>
            {(p) => (
              <Select {...p} value={f.teamId} onChange={(e) => setF({ ...f, teamId: e.target.value })}>
                <option value="">Select…</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.members} members)
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Priority">
            {(p) => (
              <Select {...p} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as typeof f.priority })}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            )}
          </Field>
          <Field label="Instructions" required error={err.instructions}>
            {(p) => <Textarea {...p} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} />}
          </Field>
          <Field label="Resources needed" hint="Comma-separated.">
            {(p) => (
              <input
                {...p}
                value={f.resources}
                onChange={(e) => setF({ ...f, resources: e.target.value })}
                className="min-h-11 w-full rounded-fs-md border border-fs-input px-3 text-sm"
              />
            )}
          </Field>
          <div className="rounded-fs-md border border-fs-input p-3">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={f.auth}
                onChange={(e) => setF({ ...f, auth: e.target.checked })}
                className="mt-0.5 size-5 accent-[#1764B0]"
              />
              <span>
                <strong>I authorize this assignment.</strong>
                <span className="block text-xs text-fs-muted">Dispatch decisions are made by people, not by the planner.</span>
              </span>
            </label>
            {err.auth && (
              <p role="alert" className="mt-2 text-xs font-medium text-fs-critical">
                {err.auth}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Create assignment</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
