# Page Inventory (35 candidate pages)
Each page is its own route with an individual screenshot in `design/screenshots/<portal>/` (desktop 1440 px) and `.../mobile/` (375 px). "MVP" refs: `docs/REQUIREMENTS.md`. **Schema gap** = prototype shows data that the approved data model (`DATABASE_SCHEMA.md`) does not hold yet; proposed only, no migration written.

## Citizen (16)
| # | Page | Route | MVP ref | Treatment |
|---|---|---|---|---|
| 01 | Dashboard | `/citizen` | FR-1, FR-3 | Full. Warning banner, shortcuts, requests, map preview, guidance |
| 02 | Flood Alerts | `/alerts` | FR-3 | Full. Tabs, search, severity filter. Severity/expiry = schema gaps |
| 03 | Alert Details | `/alerts/[id]` | FR-3 | Full. Instructions, map, related shelters |
| 04 | Flood Map | `/map` | FR-8 | Full. Layers, legend, highlight, search; simulated geometry |
| 05 | Help Request | `/help` | FR-3, OF-1..3 | Full form, validation, review dialog, offline save. Attachments **deferred** (no uploads in MVP). Category/people/location text = schema gaps |
| 06 | My Requests | `/requests` | FR-9 | Full. Filter, search, sort, pagination, sync column |
| 07 | Request Details | `/requests/[id]` | FR-9 | Full. Timeline, verification, sync |
| 08 | Shelter Finder | `/shelters` | FR-3, TS-6 | Full. List/map, search, sort, accessibility filter, freshness; verified only |
| 09 | Shelter Details | `/shelters/[id]` | FR-3 | Full |
| 10 | Safety Guidance | `/guidance` | FR-3 | Full. Before/during/after checklists. Text is generic prototype copy, no authority cited |
| 11 | AI Planner | `/planner` | FR-6 | Full (simulated output) |
| 12 | Damage Report | `/damage` | FR-10a | Full. Attachments deferred |
| 13 | Recovery Assistance | `/recovery` | FR-10a–c | Full. Own reports + de-identified area needs; citizen area read matches migration 0006 |
| 14 | Offline Queue | `/offline` | FR-7, OF-1..4 | Full. Retry, conflict, failure simulation |
| 15 | Notifications | `/notifications` | none (Post: push/SMS) | **Prototype-only** in-app list |
| 16 | Profile & Settings | `/settings` | none | UI only; password change disabled (auth is Supabase); reset-prototype-data action |

## Government (19)
| # | Page | Route | MVP ref | Treatment |
|---|---|---|---|---|
| 01 | Command Center | `/government` | FR-1 | Full (KPIs from store; no invented metrics) |
| 02 | Incidents | `/incidents` | FR-1 | Table. **Create incident deferred** (single active incident in MVP) |
| 03 | Incident Details | `/incidents/[id]` | FR-1 | Full. Timeline is derived from audit entries |
| 04 | Official Alerts | `/alerts` | FR-2 | Full |
| 05 | Create & Review Alert | `/alerts/new` | FR-2, TS-4 | Full. Preview, authorization checkbox, confirm dialog, draft |
| 06 | Report Verification | `/reports` | FR-2/FR-9 | Full. Tabs, filters, search |
| 07 | Report Details | `/reports/[id]` | FR-9 | Full. Verify/reject/clarify with notes, audit panel. Evidence deferred |
| 08 | Rescue Coordination | `/rescue` | FR-4a | Full. Create assignment (verified report, available team, authorization) |
| 09 | Assignment Details | `/rescue/[id]` | FR-4a | Full. Status updates (prototype plays the team role) |
| 10 | Resources | `/resources` | FR-4b (Should) | Table + history drawer |
| 11 | Shelter Management | `/shelters` | FR-4a, FR-11 | Table + occupancy update with validation |
| 12 | NGO Coordination | `/ngos` | FR-4 (Should) | Thin: orgs, teams, drawer |
| 13 | Relief Distribution | `/relief` | FR-5 | Needs + distributions with pledge → need → delivery trace |
| 14 | Recovery Management | `/recovery` | FR-10b–d | Verify/reject needs; forward-only assistance status |
| 15 | AI Planner | `/planner` | FR-6 | Full (simulated) |
| 16 | Analytics | `/analytics` | none required | Counts from store + one **synthetic** series labeled as such; no response-time/outcome claims |
| 17 | Audit Logs | `/audit` | TS-2/TS-5 | Full; matches `audit_events` (PII-free) |
| 18 | Notifications | `/notifications` | none | Prototype-only |
| 19 | Profile & Settings | `/settings` | none | UI only |

## Deferred / excluded
Create incident, attachments/evidence upload, push/SMS notifications, password management UI, multi-incident operations, compensation/payments, real prediction, i18n. Rescue/NGO and Donor portals are not in this scope; shared shell, tokens, `DataTable`, `StatusTag` and store are built to be reused.

## Schema gaps surfaced `[PROPOSED]` (no migration written)
`alerts.severity`, `alerts.expires_at`; `help_requests.category`, `people_count`, `location_text`, `priority`; `damage_reports` already has category/location. Decide in Phase 3 (core flow) before building real pages.
