"use server";
import { ZodError } from "zod";
import { assertPermission, requireActionSession } from "@/lib/auth/authorize";
import { AppError } from "@/lib/errors";
import { allow } from "@/lib/security/rate-limit";
import { fieldErrorsOf, type FormState } from "@/lib/validation/auth";
import { submitHelpRequest } from "@/services/production/requests";

export type HelpState = (NonNullable<FormState> & { requestId?: string }) | undefined;

// "Received" is only reported after the database confirmed the insert (OF-3); the client key makes retries idempotent.
export async function submitHelp(_prev: HelpState, form: FormData): Promise<HelpState> {
  try {
    const s = await requireActionSession("help_request:create");
    await assertPermission(s, "help_request:create");
    if (!allow(`help:${s.user.id}`, 10, 60 * 60 * 1000)) return { error: "Too many requests. Please wait a while and try again." };
    const get = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");
    const r = await submitHelpRequest(
      {
        category: get("category"),
        areaId: get("areaId"),
        location: get("location"),
        description: get("description"),
        people: get("people"),
      },
      s.user.id,
      get("key"),
    );
    return { message: r.duplicate ? "This request was already received." : "Your request was received by the server.", requestId: r.id };
  } catch (e) {
    if (e instanceof ZodError) return { error: "Please correct the highlighted fields.", fieldErrors: fieldErrorsOf(e) };
    if (e instanceof AppError) return { error: e.message };
    return { error: "We could not submit your request. Nothing was received. Please try again." };
  }
}
