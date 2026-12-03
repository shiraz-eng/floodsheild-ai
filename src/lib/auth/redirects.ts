// Safe post-authentication redirects (prevents open redirects). Only same-origin paths under known application areas pass.
const ALLOWED = ["citizen", "government", "rescue", "donor", "account"] as const;

/**
 * Returns `raw` only if it is a relative path inside an allowed area; otherwise `fallback`.
 * Rejects absolute URLs, protocol-relative (`//host`), backslashes, control characters and encoded tricks.
 */
export function safeNext(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  let url: URL;
  try {
    url = new URL(raw, "http://localhost");
  } catch {
    return fallback;
  }
  if (url.origin !== "http://localhost") return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    return fallback;
  }
  if (decoded.includes("\\") || decoded.startsWith("//")) return fallback;
  const first = decoded.split("/")[1] ?? "";
  if (!(ALLOWED as readonly string[]).includes(first)) return fallback;
  return url.pathname + url.search;
}
