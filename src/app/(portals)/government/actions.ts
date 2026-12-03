"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { assertPermission, requireActionSession } from "@/lib/auth/authorize";
import { AppError } from "@/lib/errors";
import type { Permission } from "@/lib/auth/permissions";
import { alertDraftSchema, createAlertDraft, publishAlert, withdrawAlert } from "@/services/production/alerts";
import { createAssignment } from "@/services/production/assignments";
import { reviewRequest } from "@/services/production/requests";

const get = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const back = (path: string, error?: string) => redirect(error ? `${path}?error=${encodeURIComponent(error)}` : path);

async function guard(p: Permission) {
  const s = await requireActionSession(p);
  await assertPermission(s, p);
  return s;
}
const msg = (e: unknown) =>
  e instanceof AppError
    ? e.message
    : e instanceof ZodError
      ? (e.issues[0]?.message ?? "Invalid input.")
      : "Something went wrong. Please try again.";

// Publication is a human decision: the form requires an explicit authorization checkbox; the database re-checks the role.
export async function publishAlertAction(form: FormData) {
  let err: string | undefined;
  try {
    await guard("alert:publish");
    if (get(form, "authorize") !== "yes") throw new AppError("VALIDATION", "Confirm that you are authorized to publish this alert.");
    await publishAlert(get(form, "id"));
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/government/alerts");
  back("/government/alerts", err);
}
export async function withdrawAlertAction(form: FormData) {
  let err: string | undefined;
  try {
    await guard("alert:publish");
    await withdrawAlert(get(form, "id"));
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/government/alerts");
  back("/government/alerts", err);
}
export async function createAlertAction(form: FormData) {
  let err: string | undefined;
  try {
    const s = await guard("alert:publish");
    const input = alertDraftSchema.parse({
      title: get(form, "title"),
      body: get(form, "body"),
      location: get(form, "location"),
      severity: get(form, "severity"),
      source: get(form, "source") || s.user.orgs[0]?.name || "Government",
      expiresAt: get(form, "expiresAt") || undefined,
    });
    await createAlertDraft(input, s.user.id);
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/government/alerts");
  back(err ? "/government/alerts/new" : "/government/alerts", err);
}
export async function reviewRequestAction(form: FormData) {
  const id = get(form, "id");
  let err: string | undefined;
  try {
    await guard("help_request:review");
    await reviewRequest(id, { decision: get(form, "decision"), note: get(form, "note") || undefined });
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/government/reports");
  back(`/government/reports/${id}`, err);
}

// Assignment is a human decision (no AI path): verified requests only; the database re-checks role, request state and organization kind.
export async function createAssignmentAction(form: FormData) {
  const id = get(form, "requestId");
  let err: string | undefined;
  try {
    await guard("assignment:create");
    if (get(form, "authorize") !== "yes") throw new AppError("VALIDATION", "Confirm that you authorize this assignment.");
    await createAssignment({
      requestId: id,
      orgId: get(form, "orgId"),
      priority: get(form, "priority"),
      instructions: get(form, "instructions"),
    });
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/government/reports");
  back(`/government/reports/${id}`, err);
}
