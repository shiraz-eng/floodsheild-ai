"use client";
// Client component so the Field render-prop children are created on the client (a server page cannot pass functions to Field).
import { Button, Field, Input, Select, Textarea } from "@/components/ui/core";

export function AlertDraftForm({
  action,
  severities,
}: {
  action: (form: FormData) => void | Promise<void>;
  severities: readonly string[];
}) {
  return (
    <form action={action} className="space-y-4">
      <Field label="Title" required>
        {(f) => <Input {...f} name="title" maxLength={120} />}
      </Field>
      <Field label="Severity" required>
        {(f) => (
          <Select {...f} name="severity" defaultValue="advisory">
            {severities.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Location or zone" required>
        {(f) => <Input {...f} name="location" maxLength={200} />}
      </Field>
      <Field label="Alert text" required>
        {(f) => <Textarea {...f} name="body" rows={5} maxLength={2000} />}
      </Field>
      <Field label="Issuing authority">
        {(f) => <Input {...f} name="source" maxLength={120} placeholder="Defaults to your organization" />}
      </Field>
      <Field label="Expires (optional)">{(f) => <Input {...f} name="expiresAt" type="datetime-local" />}</Field>
      <Button type="submit">Save draft</Button>
    </form>
  );
}
