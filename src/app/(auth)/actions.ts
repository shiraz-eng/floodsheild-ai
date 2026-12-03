"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { assertPermission, requireActionSession, requireSignedIn } from "@/lib/auth/authorize";
import { safeNext } from "@/lib/auth/redirects";
import { logSecurityEvent } from "@/lib/audit";
import { isSupabaseConfigured, siteUrl } from "@/lib/config/env";
import { AppError } from "@/lib/errors";
import { allow } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  accessRequestSchema,
  decisionSchema,
  fieldErrorsOf,
  forgotSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetSchema,
  type FormState,
} from "@/lib/validation/auth";

// Server actions for authentication. Conventions:
//  - Server Actions carry Next's built-in origin check (CSRF); nothing state-changing is reachable by GET.
//  - Generic outward messages: never reveal whether an email exists, which factor failed, or provider internals.
//  - Redirect targets pass through safeNext() (allow-list).
const GENERIC_LOGIN_ERROR = "Sign-in failed. Check your email and password, or reset your password.";
const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
const UNAVAILABLE = "Sign-in is not available right now. Please try again later.";
const EMAIL_UNAVAILABLE = "Account emails are not available right now. Please try again later.";

/** Base URL for emailed links, or null. A missing/invalid value is logged for the operator (no secrets) and shown to users generically. */
function emailBase(): string | null {
  const base = siteUrl();
  if (!base) {
    console.error(
      "[auth] NEXT_PUBLIC_SITE_URL is missing or not https/localhost, so account emails are disabled. Set it (and allow-list it in Supabase Auth), then rebuild.",
    );
  }
  return base;
}

async function clientKey(scope: string, extra = "") {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return `${scope}:${ip}:${extra}`;
}
const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: UNAVAILABLE };
  const parsed = loginSchema.safeParse({ email: str(form, "email"), password: str(form, "password") });
  if (!parsed.success) return { error: GENERIC_LOGIN_ERROR };
  if (!allow(await clientKey("login", parsed.data.email), 8, 10 * 60_000) || !allow(await clientKey("login-ip"), 40, 10 * 60_000))
    return { error: TOO_MANY };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: GENERIC_LOGIN_ERROR }; // same message for unknown user, wrong password, unconfirmed email
  redirect(safeNext(str(form, "next"), "/"));
}

export async function signOut() {
  if (isSupabaseConfigured()) await (await createClient()).auth.signOut(); // revokes the session server-side and clears cookies
  redirect("/login?signedout=1");
}

export async function register(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: UNAVAILABLE };
  const parsed = registerSchema.safeParse({
    displayName: str(form, "displayName"),
    email: str(form, "email"),
    password: str(form, "password"),
    confirm: str(form, "confirm"),
    accountType: str(form, "accountType"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  if (!allow(await clientKey("register", parsed.data.email), 4, 60 * 60_000) || !allow(await clientKey("register-ip"), 20, 60 * 60_000))
    return { error: TOO_MANY };
  const base = emailBase();
  if (!base) return { error: EMAIL_UNAVAILABLE };
  const supabase = await createClient();
  // The metadata only records which of the two PUBLIC roles was chosen and a display name; the database trigger always creates a
  // citizen, and choose_donor_role() (callback) can move it to donor. Metadata can never produce a privileged role.
  await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${base}/auth/callback?next=/account`,
      data: { display_name: parsed.data.displayName, signup_role: parsed.data.accountType },
    },
  });
  // Identical response whether the address is new, already registered, or the provider declined: prevents account enumeration.
  return { message: "If this address can be registered, we have sent a confirmation link. Check your email to finish." };
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: UNAVAILABLE };
  const parsed = forgotSchema.safeParse({ email: str(form, "email") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  if (!allow(await clientKey("reset", parsed.data.email), 3, 60 * 60_000) || !allow(await clientKey("reset-ip"), 15, 60 * 60_000))
    return { error: TOO_MANY };
  const base = emailBase();
  if (!base) return { error: EMAIL_UNAVAILABLE };
  await (await createClient()).auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${base}/auth/callback?next=/reset-password` });
  return { message: "If an account exists for that address, we have sent a link to reset the password." };
}

export async function updatePassword(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: UNAVAILABLE };
  const parsed = resetSchema.safeParse({ password: str(form, "password"), confirm: str(form, "confirm") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "This reset link has expired or was already used. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "The password could not be changed. Choose a different password or request a new link." };
  await logSecurityEvent({
    actorId: data.user.id,
    action: "auth.password_changed",
    entityType: "profiles",
    entityId: data.user.id,
    outcome: "success",
  });
  redirect("/account?password=changed");
}

export async function updateDisplayName(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireSignedIn();
  const parsed = profileSchema.safeParse({ displayName: str(form, "displayName") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  // Column-level privileges + RLS allow users to change ONLY display_name (and home_area_id) on their own row.
  const { error } = await (await createClient()).from("profiles").update({ display_name: parsed.data.displayName }).eq("id", user.id);
  return error ? { error: "Your name could not be updated." } : { message: "Name updated." };
}

export async function requestAccess(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireSignedIn();
  if (user.access !== "granted" || (user.role !== "citizen" && user.role !== "donor"))
    return { error: "Only citizen or donor accounts can request staff access." };
  const parsed = accessRequestSchema.safeParse({
    organizationId: str(form, "organizationId"),
    requestedRole: str(form, "requestedRole"),
    justification: str(form, "justification"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  if (!allow(`access-request:${user.id}`, 5, 60 * 60_000)) return { error: TOO_MANY };
  const { error } = await (await createClient()).from("access_requests").insert({
    user_id: user.id,
    organization_id: parsed.data.organizationId,
    requested_role: parsed.data.requestedRole,
    justification: parsed.data.justification,
  });
  if (error) {
    if (error.code === "23505") return { error: "You already have a pending request for that organization." };
    return { error: "The request could not be submitted. Check that the organization type matches the access you need." };
  }
  return { message: "Request submitted. An authorized coordinator will review it. You will keep citizen access until it is approved." };
}

export async function withdrawAccessRequest(form: FormData) {
  await requireSignedIn();
  const id = str(form, "id");
  if (/^[0-9a-f-]{36}$/i.test(id)) await (await createClient()).rpc("withdraw_access_request", { p_id: id });
  redirect("/account/access");
}

/** Coordinator decision. The database function re-checks coordinator scope; this layer adds the session/role check and audit of refusals. */
export async function decideAccessRequest(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const session = await requireActionSession("access_request.decide");
    if (!session.user.isCoordinator) {
      await logSecurityEvent({
        actorId: session.user.id,
        action: "authz.denied:access_request.decide",
        entityType: "access_requests",
        outcome: "denied",
      });
      throw new AppError("FORBIDDEN", "Only an organization coordinator can decide access requests.");
    }
    await assertPermission(session, "report:verify", "access_request.decide"); // government-role gate (defense in depth)
    const parsed = decisionSchema.safeParse({ id: str(form, "id"), decision: str(form, "decision"), note: str(form, "note") || undefined });
    if (!parsed.success) return { error: "Invalid request." };
    const supabase = await createClient();
    const { error } = await supabase.rpc(parsed.data.decision === "approve" ? "approve_access_request" : "reject_access_request", {
      p_id: parsed.data.id,
      p_note: parsed.data.note ?? null,
    });
    if (error) return { error: "That request could not be decided. It may already be decided or outside your scope." };
    return { message: parsed.data.decision === "approve" ? "Access approved." : "Request rejected." };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}
