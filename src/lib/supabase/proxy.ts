import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDemoMode, isSupabaseConfigured, publicEnv } from "@/lib/config/env";

const AREAS = ["/citizen", "/government", "/rescue", "/donor", "/account"];
const inArea = (path: string) => AREAS.some((a) => path === a || path.startsWith(`${a}/`));

/**
 * Refreshes the auth session cookie (Next 16 `proxy.ts`) and applies a COARSE redirect for signed-out visitors.
 * This is a convenience (and an early exit), NOT authorization: layouts, server actions and Row Level Security re-check every
 * request. Explicit demo mode leaves the synthetic portals open but never the /account area.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;
  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser(); // validated with the Auth server; refreshes tokens when needed

  const path = request.nextUrl.pathname;
  const protectedPath = inArea(path) && (!isDemoMode() || path === "/account" || path.startsWith("/account/"));
  if (!protectedPath) return response;

  if (!data.user) {
    const hadSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
    const url = request.nextUrl.clone();
    url.pathname = hadSession ? "/session-expired" : "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c)); // keep any cookie changes (e.g. cleared expired tokens)
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  response.headers.set("Cache-Control", "private, no-store"); // user-specific: never stored by shared caches
  return response;
}
