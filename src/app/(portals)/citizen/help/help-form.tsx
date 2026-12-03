"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Banner } from "@/components/feedback/states";
import { Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/core";
import { HELP_CATEGORIES } from "@/lib/validation/reports";
import { submitHelp, type HelpState } from "./actions";

export function HelpForm({ areas }: { areas: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<HelpState, FormData>(submitHelp, undefined);
  const [key] = useState(() => crypto.randomUUID());
  const fe = state?.fieldErrors ?? {};
  if (state?.requestId)
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Request received" />
        <Card className="space-y-3 p-4">
          <Banner tone="info" title={state.message ?? "Received"}>
            Authorized staff will review it. Submitting does not guarantee rescue or a response time. If life is in danger, contact local
            emergency services.
          </Banner>
          <Link className="font-semibold text-fs-action hover:underline" href={`/citizen/requests/${state.requestId}`}>
            Track this request
          </Link>
        </Card>
      </div>
    );
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Emergency Help Request"
        subtitle="A request is only shown as received after the server confirms it. Submitting does not guarantee rescue or dispatch."
      />
      <Card className="p-4">
        {state?.error ? (
          <Banner tone="critical" title="Not submitted">
            {state.error}
          </Banner>
        ) : null}
        <form action={action} className="space-y-4" noValidate>
          <input type="hidden" name="key" value={key} />
          <Field label="Category" error={fe.category} required>
            {(f) => (
              <Select {...f} name="category" defaultValue="">
                <option value="" disabled>
                  Choose…
                </option>
                {HELP_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Area" error={fe.areaId} required>
            {(f) => (
              <Select {...f} name="areaId" defaultValue="">
                <option value="" disabled>
                  Choose…
                </option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Location (street or landmark)" error={fe.location} required>
            {(f) => <Input {...f} name="location" maxLength={200} />}
          </Field>
          <Field label="People needing help" error={fe.people} required>
            {(f) => <Input {...f} name="people" type="number" min={0} max={500} defaultValue={1} />}
          </Field>
          <Field label="What is happening?" error={fe.description} required>
            {(f) => <Textarea {...f} name="description" rows={5} maxLength={2000} />}
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Submitting…" : "Submit request"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
