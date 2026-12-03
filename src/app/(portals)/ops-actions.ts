"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { assertOrgMember, assertPermission, requireActionSession } from "@/lib/auth/authorize";
import type { Permission } from "@/lib/auth/permissions";
import { safeNext } from "@/lib/auth/redirects";
import { AppError } from "@/lib/errors";
import { recordDistribution, updateDistributionStatus } from "@/services/production/distributions";
import { updateIncident } from "@/services/production/incidents";
import { allocateResource, createResource } from "@/services/production/resources";
import { updateOccupancy, verifyShelter } from "@/services/production/shelters";

// Operational actions shared by the government and rescue portals. Each action: server session -> app-level permission -> service
// (RLS + SQL functions re-check). The redirect target is allow-listed with safeNext(); errors travel as a short message only.
const get = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const msg = (e: unknown) =>
  e instanceof AppError
    ? e.message
    : e instanceof ZodError
      ? (e.issues[0]?.message ?? "Invalid input.")
      : "Something went wrong. Please try again.";

async function run(form: FormData, perm: Permission, work: (s: Awaited<ReturnType<typeof requireActionSession>>) => Promise<void>) {
  const back = safeNext(get(form, "back"), "/account");
  let err: string | undefined;
  try {
    const s = await requireActionSession(perm);
    await assertPermission(s, perm);
    await work(s);
  } catch (e) {
    err = msg(e);
  }
  revalidatePath(back);
  redirect(err ? `${back}?error=${encodeURIComponent(err)}` : back);
}

export async function updateOccupancyAction(form: FormData) {
  await run(form, "shelter:update_capacity", async () => updateOccupancy({ id: get(form, "id"), occupancy: get(form, "occupancy") }));
}
export async function verifyShelterAction(form: FormData) {
  await run(form, "report:verify", async () => verifyShelter(get(form, "id"))); // the database trigger also restricts verification to government
}
export async function createResourceAction(form: FormData) {
  await run(form, "assignment:update", async (s) => {
    await assertOrgMember(s, get(form, "orgId"), "resource:create");
    await createResource({
      orgId: get(form, "orgId"),
      kind: get(form, "kind"),
      label: get(form, "label"),
      quantity: get(form, "quantity"),
    });
  });
}
export async function allocateResourceAction(form: FormData) {
  await run(form, "assignment:update", async () =>
    allocateResource({ resourceId: get(form, "resourceId"), quantity: get(form, "quantity"), note: get(form, "note") || undefined }),
  );
}
export async function updateIncidentAction(form: FormData) {
  await run(form, "alert:publish", async () =>
    updateIncident({ id: get(form, "id"), severity: get(form, "severity"), summary: get(form, "summary") }),
  );
}
export async function recordDistributionAction(form: FormData) {
  await run(form, "assignment:update", async (s) => {
    await assertOrgMember(s, get(form, "orgId"), "distribution:create");
    await recordDistribution({
      needId: get(form, "needId"),
      orgId: get(form, "orgId"),
      quantity: get(form, "quantity"),
      unit: get(form, "unit") || undefined,
      pledgeId: get(form, "pledgeId") || undefined,
    });
  });
}
export async function updateDistributionAction(form: FormData) {
  await run(form, "assignment:update", async () => updateDistributionStatus({ id: get(form, "id"), status: get(form, "status") }));
}
