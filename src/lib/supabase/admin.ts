import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/config/env";
import { serverEnv } from "@/lib/config/server-env";

/**
 * Service-role client for trusted server code only (audit writes, planner run records, admin scripts' server equivalents).
 * Bypasses RLS: never use it to read data on behalf of a user without an explicit authorization check. Not used in Phase 5.
 */
export function createAdminClient() {
  const key = serverEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!publicEnv.supabaseUrl || !key) throw new Error("Admin Supabase client is not configured.");
  return createSupabaseClient(publicEnv.supabaseUrl, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
