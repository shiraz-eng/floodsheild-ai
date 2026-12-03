// Small in-memory fixed-window limiter for our own form actions (ADR-0019). It is per server instance and resets on restart, so it
// is a best-effort speed bump, not a distributed guarantee. Supabase Auth applies its own provider-side limits (see docs/AUTHENTICATION.md).
const hits = new Map<string, { count: number; resetAt: number }>();

/** Returns true while the caller is within `limit` attempts per `windowMs` for `key`. */
export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const cur = hits.get(key);
  if (!cur || cur.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    return true;
  }
  cur.count += 1;
  return cur.count <= limit;
}

export const _resetRateLimits = () => hits.clear();
