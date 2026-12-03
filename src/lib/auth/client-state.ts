// Browser-side, user-specific state must not survive sign-out or leak to the next user of a shared device.
// Rule for ALL future local storage (Phase 8 offline outbox/cache): scope every record by user id, register its storage key prefix
// here, and clear it in clearLocalUserState() before the session ends. Unsent offline items are only retained when the same user
// signs back in and has explicitly agreed to keep them (see docs/OFFLINE_ARCHITECTURE.md section 6).
const PREFIXES = ["fs-proto-"]; // demo store; add `fs-outbox-`, `fs-cache-` when the offline layer exists

export function clearLocalUserState(): void {
  try {
    for (const k of Object.keys(localStorage)) if (PREFIXES.some((p) => k.startsWith(p))) localStorage.removeItem(k);
    for (const k of Object.keys(sessionStorage)) if (PREFIXES.some((p) => k.startsWith(p))) sessionStorage.removeItem(k);
  } catch {
    /* storage unavailable */
  }
}
