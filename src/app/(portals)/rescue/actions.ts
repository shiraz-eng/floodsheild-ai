"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { assertOrgMember, assertPermission, requireActionSession } from "@/lib/auth/authorize";
import { AppError } from "@/lib/errors";
import { addFieldReport, getAssignment, updateAssignmentStatus } from "@/services/production/assignments";

const get = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const msg = (e: unknown) =>
  e instanceof AppError
    ? e.message
    : e instanceof ZodError
      ? (e.issues[0]?.message ?? "Invalid input.")
      : "Something went wrong. Please try again.";

async function ownAssignment(id: string) {
  const s = await requireActionSession("assignment:update");
  await assertPermission(s, "assignment:update");
  const a = await getAssignment(id); // RLS: only this organization's assignment is visible
  if (!a) throw new AppError("NOT_FOUND", "That item is not available.");
  await assertOrgMember(s, a.assignment.organizationId, "assignment:update");
  return { s, a };
}

export async function updateAssignmentAction(form: FormData) {
  const id = get(form, "id");
  let err: string | undefined;
  try {
    await ownAssignment(id);
    await updateAssignmentStatus({ id, status: get(form, "status"), note: get(form, "note") || undefined });
  } catch (e) {
    err = msg(e);
  }
  revalidatePath("/rescue", "layout");
  redirect(`/rescue/assignments/${id}${err ? `?error=${encodeURIComponent(err)}` : ""}`);
}

export async function addFieldReportAction(form: FormData) {
  const id = get(form, "id");
  let err: string | undefined;
  try {
    const { a } = await ownAssignment(id);
    await addFieldReport({ assignmentId: id, observation: get(form, "observation") }, a.assignment.organizationId);
  } catch (e) {
    err = msg(e);
  }
  revalidatePath(`/rescue/assignments/${id}`);
  redirect(`/rescue/assignments/${id}${err ? `?error=${encodeURIComponent(err)}` : ""}`);
}
