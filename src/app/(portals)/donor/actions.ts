"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { assertPermission, requireActionSession } from "@/lib/auth/authorize";
import { AppError } from "@/lib/errors";
import { createPledge, withdrawPledge } from "@/services/production/pledges";

const get = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const msg = (e: unknown) =>
  e instanceof AppError
    ? e.message
    : e instanceof ZodError
      ? (e.issues[0]?.message ?? "Invalid input.")
      : "Something went wrong. Please try again.";
const done = (err?: string) => {
  revalidatePath("/donor");
  redirect(err ? `/donor?error=${encodeURIComponent(err)}` : "/donor");
};

// A pledge is a commitment, not a payment and not a delivery. The database re-checks role, verified need, unit and remaining quantity.
export async function createPledgeAction(form: FormData) {
  let err: string | undefined;
  try {
    const s = await requireActionSession("pledge:create");
    await assertPermission(s, "pledge:create");
    await createPledge({ needId: get(form, "needId"), quantity: get(form, "quantity"), unit: get(form, "unit") || undefined });
  } catch (e) {
    err = msg(e);
  }
  done(err);
}
export async function withdrawPledgeAction(form: FormData) {
  let err: string | undefined;
  try {
    const s = await requireActionSession("pledge:create");
    await assertPermission(s, "pledge:create");
    await withdrawPledge(get(form, "id"));
  } catch (e) {
    err = msg(e);
  }
  done(err);
}
