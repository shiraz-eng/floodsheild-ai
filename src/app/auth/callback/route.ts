import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/redirects";
import { isSupabaseConfigured } from "@/lib/config/env";
import { createClient } from "@/lib/supabase/server";

const TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Email-link landing (verification, password recovery). Exchanges the one-time code/token for a session, then redirects to an
 * allow-listed path. GET only ever signs the user in with a valid one-time credential; it changes nothing else.
 * Account type: the donor choice recorded at signup only requests the restricted public donor role through choose_donor_role(),
 * which the database enforces; it can never produce a privileged role.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"), "/account");
  const fail = (reason: string) => NextResponse.redirect(`${origin}/login?error=${reason}`);
  if (!isSupabaseConfigured()) return fail("unavailable");

  const supabase = await createClient();
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type && TYPES.includes(type)) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  if (!ok) return fail("link");

  const { data } = await supabase.auth.getUser();
  if (data.user?.user_metadata?.signup_role === "donor") await supabase.rpc("choose_donor_role"); // allowed only for a fresh citizen without records
  const res = NextResponse.redirect(`${origin}${type === "recovery" ? "/reset-password" : next}`);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
