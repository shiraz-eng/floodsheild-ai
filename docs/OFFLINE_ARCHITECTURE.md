# Offline Architecture
Status: ADR-0006 **Accepted** (Dexie outbox, client idempotency keys, explicit state machine, server-wins conflicts). Details below `[PROPOSED]`. Requirements: FR-7, OF-1..4, PF-7/8, SM-6. Nothing here is built or measured.

## 1. What works offline vs online
| Feature | Offline | Notes |
|---|---|---|
| App shell, last-viewed pages | Yes (service worker precache) | Shows "Offline — data as of <time>" |
| View cached alerts, shelters, own requests | Yes, read-only, with `fetchedAt` | Stale banner; never presented as live |
| Compose help request / damage report | Yes → outbox | "Saved on device" only |
| Submit status | Needs connectivity | Server ack required for "Received" |
| Verify, assign, pledge, publish alert | **No** (online only) | Authorization decisions must not queue silently |
| AI planner | **No** (needs server). Cached last output may be shown labeled with time | No offline AI promised |
| Map | Shell + GeoJSON fixtures cached; **no basemap tiles offline** (OSM forbids bulk download) | Blank/bundled basemap |

## 2. Outbox (Dexie, `lib/offline/db.ts`)
```
outbox: { key (PK, uuid = Idempotency-Key), type: 'help_request'|'damage_report',
          payload, userId, incidentId, clientCreatedAt, state, attempts, nextAttemptAt,
          lastError?, serverId?, receivedAt?, updatedAt }
cache:  { id, kind, data, fetchedAt, userId }
```
Index `state`, `userId`. Keys generated with `crypto.randomUUID()` at compose time and **never regenerated on retry**.

## 3. State machine
```mermaid
stateDiagram-v2
  [*] --> saved_on_device
  saved_on_device --> pending_sync: online / retry
  pending_sync --> received: server ack (200/201/duplicate)
  pending_sync --> pending_sync: 5xx/timeout (backoff)
  pending_sync --> rejected: 4xx validation/403
  pending_sync --> conflict: 409 (different body for same key / stale target)
  rejected --> saved_on_device: user edits (becomes a new item with a new key)
  conflict --> received: user accepts server version
  received --> verified: server shows verification_status=verified
```
UI labels: Saved on device · Pending sync · Received · Verified · Failed (retry) · Rejected (reason) · Conflict. **"Received"/"Verified" are rendered only from server data** (OF-2). A "duplicate" server result maps to `received` (idempotent success).

## 4. Sync behavior
- **Trigger:** `online` event, app foreground, 30 s timer while pending, manual "Retry now". Detect connectivity by actual request result, not only `navigator.onLine`.
- **Batch:** POST `/api/sync/batch` ≤ 10 items, per-item result; items independent (partial success).
- **Backoff:** 2 s → 4 → 8 → … cap 5 min, jitter ±20%; reset on manual retry. After 10 failed attempts keep item but show "Needs attention".
- **Idempotency:** server `insert ... on conflict (requester_id, idempotency_key)` returns existing row (OF-3). Same key + different body → 409 → `conflict`.
- **Ordering:** FIFO per type; no dependency between items in MVP.
- **Conflict policy (MVP):** server wins; message "This item changed on the server" with server copy shown. Stale-data conflicts apply only to edits of previously received items, which MVP **does not allow offline** (create-only) → conflicts are rare by design.
- **Targets:** local save ≤ 500 ms (PF-7); sync of ≤ 5 items to "Received" ≤ 10 s after reconnect (PF-8). Unmeasured.

## 5. Service worker / PWA `[PROPOSED]`
Precache app shell and static assets; runtime stale-while-revalidate for read GETs to our own API only; **never cache** auth endpoints or responses containing PII beyond the user's own cache entries; versioned cache names, cleanup on activate. Implementation choice (hand-rolled vs library) decided in Phase 5 — avoid heavy plugin until Next 16 compatibility is checked `[UNVERIFIED]`.

## 6. Protecting local data
- Outbox/cache rows are scoped by `userId`; reads filter by the current session user.
- **Logout:** clear cache table; outbox items **not yet received** are kept only if the user confirms ("N unsent reports will stay on this device"), otherwise wiped. Default on shared device mode: wipe everything.
- **Shared-device toggle** at login (`[PROPOSED]`): disables persistence beyond the session.
- **Retention:** received items purged after 24 h; failed/rejected after 7 days; cache TTL 24 h.
- No encryption at rest in browser storage (not meaningfully protectable without a user secret) → **minimize**: store only form fields the user typed; no tokens, no other users' data. Stated limitation in `SECURITY_ARCHITECTURE.md`.
- Session expiry while offline: items stay in outbox, sync resumes after sign-in as the same user; different user signing in cannot see/send them.

## 7. Freshness indicators
Every cached list shows `fetchedAt` ("Updated 12 min ago"); beyond the freshness window (shelters 6 h, alerts 15 min `[PROPOSED]`) shows "Possibly outdated" and suppresses "available" claims (TS-6).

## 8. Test plan (→ `TESTING.md`)
Playwright with `context.setOffline`: save offline → label "Saved on device" → reconnect → "Pending sync" → "Received" only after ack; force 500 → stays pending; double click/replay → one row; 400 → rejected; same key different body → conflict; logout wipes; second user cannot see items; kill tab mid-sync → no duplicate on resume.
