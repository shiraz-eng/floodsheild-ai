"use client";
import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/config/env";

/** Browser client: publishable (anon) key only. RLS is the authorization boundary (Phase 6). */
export function createClient() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseAnonKey) {
    throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  }
  return createBrowserClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}
