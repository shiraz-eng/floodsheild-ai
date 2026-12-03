# Workflows
Status: **[PROPOSED]**. All workflows operate on one active `incident_id` and simulated data. Roles: Cit=citizen, Gov=government, NGO=rescue/NGO, Don=donor. Failure handling follows TS-7 (visible fallback message, never silent loss).

## 1. Official alert publication → citizen view
```mermaid
sequenceDiagram
  actor Gov
  participant App as Next.js
  participant DB as Postgres+RLS
  actor Cit
  Gov->>App: createAlert(draft)
  App->>DB: insert alerts(status=draft)
  Gov->>App: publishAlert
  App->>DB: update status=published, published_at (audit_event)
  Cit->>App: open dashboard / poll or realtime
  App->>DB: select published alerts (RLS)
  App-->>Cit: Official alert card (source, time, verification, simulated)
```
States: `draft → published → withdrawn`; edit after publish sets `updated_at` and shows "updated". Failure: DB/network down → citizen sees cached alerts with "last updated <time>" (never shown as live). Withdrawn alerts disappear from citizen list and remain in audit.

## 2. Help request → verification
```mermaid
stateDiagram-v2
  [*] --> SavedOnDevice: offline submit
  SavedOnDevice --> PendingSync: connectivity / retry
  [*] --> Received: online submit acked
  PendingSync --> Received: server ack
  PendingSync --> Rejected: validation / 4xx
  PendingSync --> Conflict: server state differs
  Received --> UnderReview: NGO opens
  UnderReview --> Verified: Gov/NGO verifies*
  Verified --> Assigned: assignment (human)
  Assigned --> Resolved
```
*`verification_status` itself is Gov-only (DB trigger); NGO moves workflow `status`. Citizen sees badge for every state (FR-9); "Received" appears only after server ack (OF-2). Duplicate submit with same key returns the original row.

## 3. Rescue assignment
```mermaid
sequenceDiagram
  actor Gov
  actor NGO
  participant App
  participant DB
  Note over App: Planner may suggest, never assigns
  Gov->>App: createAssignment(request, organization)
  App->>DB: insert rescue_assignments(proposed) + audit
  NGO->>App: accept / decline
  App->>DB: update status (RLS: member of org)
  NGO->>App: en_route → completed
  App->>DB: update; request.status → resolved (by NGO/Gov)
```
Failure: org declines → assignment `declined`, request returns to `verified` queue for Gov; two orgs cannot hold an active assignment for the same request (partial unique index).

## 4. Shelter capacity & resources
```mermaid
sequenceDiagram
  actor NGO
  actor Gov
  actor Cit
  NGO->>App: updateCapacity(occupancy)
  App->>DB: update shelters (check occ<=cap), updated_at=now
  Gov->>App: verifyShelter
  App->>DB: verification_status=verified (gov only)
  Cit->>App: shelter list
  App->>DB: select verified only
  App-->>Cit: shown with "last updated"; if stale (>freshness window) shows "status unconfirmed", not "available"
```

## 5. Verified need → pledge → distribution
```mermaid
stateDiagram-v2
  [*] --> NeedCreated: NGO creates (unverified)
  NeedCreated --> NeedVerified: Gov verifies
  NeedVerified --> Pledged: Donor pledges (verified only)
  Pledged --> Acknowledged: NGO acknowledges
  Acknowledged --> InTransit: distribution planned
  InTransit --> Delivered: NGO records delivery
  Delivered --> [*]: donor sees trace pledge→need→distribution
```
Failure: need un-verified/rejected after pledge → pledge flagged "need under review" (no deletion); pledge insert on unverified need is rejected by RLS.

## 6. Recovery reporting & assistance tracking
```mermaid
sequenceDiagram
  actor Cit
  actor NGO
  actor Gov
  actor Don
  Cit->>App: damage report (idempotent, may be offline)
  App->>DB: damage_reports(received)
  NGO->>App: assess → createNeedFromReport (type=recovery)
  Gov->>App: verifyNeed
  NGO->>App: addAssistanceUpdate (assessed→verified→assistance_planned→delivered)
  Don->>App: pledge to verified recovery need
  App-->>Don: trace pledge → need → assistance status
```
Assistance status is forward-only, timestamped via `assistance_updates` (append-only). Excluded: compensation processing, damage prediction.

## 7. AI Flood Action Planner
```mermaid
sequenceDiagram
  actor User
  participant API as /api/planner
  participant CTX as Context builder
  participant AI as Gemini adapter
  participant RB as Rule-based fallback
  User->>API: request (incident, role)
  API->>API: authz, rate limit, budget check
  API->>CTX: collect role-visible, verified records (RLS client)
  alt key present and budget ok
    API->>AI: structured prompt (timeout 12 s)
    AI-->>API: JSON
    API->>API: validate schema + evidence ids exist
  end
  alt any failure/invalid/missing key
    API->>RB: deterministic plan from same context
  end
  API->>DB: planner_runs (mode ai|fallback, reason)
  API-->>User: PlannerOutput labeled "AI-generated" or "Rule-based fallback"; human-review required
```

## 8. Offline report saving & sync
```mermaid
sequenceDiagram
  actor Cit
  participant UI
  participant IDB as IndexedDB outbox
  participant API as /api/sync/batch
  participant DB
  Cit->>UI: submit while offline
  UI->>IDB: put {key, payload, state=saved_on_device}  (≤500 ms)
  UI-->>Cit: "Saved on device" (not received)
  Note over UI: online event / manual retry
  UI->>IDB: state=pending_sync
  UI->>API: batch (Idempotency-Key per item)
  API->>DB: insert ... on conflict (requester_id, idempotency_key) do nothing
  API-->>UI: per-item result
  UI->>IDB: received | duplicate→received | rejected | conflict
  UI-->>Cit: "Received" only now; "Verified" later when Gov verifies
```
Failure/recovery: 5xx/timeout → remain `pending_sync`, exponential backoff + manual "Retry now"; 4xx validation → `rejected` with reason and edit option; stale data conflict → `conflict`, server wins, user sees message (ADR-0006). Details: `OFFLINE_ARCHITECTURE.md`.

## Shared incident context
Every workflow row carries `incident_id`; server resolves the single active incident (`incidents.status='active'`) and rejects writes against closed incidents (422).
