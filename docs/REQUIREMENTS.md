# Requirements
Source: concept brief `[§]` refs. MoSCoW and MVP tiering are **[PROPOSED]** pending approval. Tier: **MVP** / **Post** (post-MVP) / **Excl** (excluded).

## Functional
| ID | Requirement | MoSCoW | Tier |
|---|---|---|---|
| FR-1 | Four role-based dashboards, shared navigation, consistent incident context | Must | MVP |
| FR-2 | Government: create/publish/edit alerts (location, time, source, status) and set verification status | Must | MVP |
| FR-3 | Citizen: warning view, safety guidance, shelter directory, help-request form, request status | Must | MVP |
| FR-4a | NGO/rescue: shelter capacity, assignments, help-request review/status update | Must | MVP |
| FR-4b | NGO/rescue: volunteer/resource records (simple list), field reports | Should | MVP-lite |
| FR-4c | Routes management | Could | Post |
| FR-5 | Donor: verified needs list, pledge, status traceable pledge → need → distribution | Must | MVP |
| FR-6 | AI Flood Action Planner on supplied/simulated context: what's happening / do now / do next, with evidence, uncertainty, human-review labels | Must | MVP |
| FR-7 | Offline local save + visible sync status | Must | MVP |
| FR-8 | Simulated flood map; clearly labeled scenario data; reproducible demo | Must | MVP |
| FR-9 | Every request/report shows received/pending/verified status | Must | MVP |
| FR-10a | Recovery: basic damage report (citizen/NGO; location, category, description, simulated flag) | Must | MVP |
| FR-10b | Recovery: needs assessment — NGO turns damage reports into recovery needs | Must | MVP |
| FR-10c | Recovery: assistance status tracking (reported → assessed → verified → assistance planned → delivered) | Must | MVP |
| FR-10d | Recovery: Government/authorized verification of recovery needs | Must | MVP |
| FR-10e | Recovery-related donor pledges (reuse FR-5 flow on needs of type `recovery`) | Must | MVP |
| FR-10f | Follow-up actions, resilience planning | Could | Post |
| FR-12 | Demo accounts for all four roles on seeded simulated data; one-command/seed reset | Must | MVP |
| FR-11 | Gov: shelter verification and reported floodwater condition management | Should | MVP-lite |

## Offline [§6]
| ID | Requirement | MoSCoW |
|---|---|---|
| OF-1 | States: Saved on device → Pending sync → Received → Verified | Must |
| OF-2 | Never imply delivery before confirmation | Must |
| OF-3 | Duplicates handled (idempotent submit) | Must |
| OF-4 | Conflict/stale-data UI handled visibly | Should (basic message = Must) |

## Trust, safety, responsible AI [§9]
TS-1 official vs AI vs user content distinct · TS-2 source/timestamp/verification/uncertainty shown · TS-3 simulated never presented as live · TS-4 AI advisory, dispatch human-authorized · TS-5 PII protected, RBAC least privilege · TS-6 no availability claims unless verified and current · TS-7 fallback messaging when data/connectivity/AI unavailable. **All Must / MVP.**

## Non-functional
| ID | Requirement | MoSCoW |
|---|---|---|
| NFR-1 | Accessible, usable under stress (large targets, plain language, keyboard, contrast) | Must |
| NFR-2 | Reproducible, safe demo from seed data | Must |
| NFR-3 | No unverified impact or live-integration claims | Must |
| NFR-4 | Works on a phone-width viewport `[PROPOSED]` | Should |
| NFR-5 | Performance targets met under defined conditions (see Performance targets) | Must (to be measured) |
| NFR-6 | Responsive desktop + mobile layouts | Must |
| NFR-7 | Hosted public MVP + local backup; documented local run and environment variables | Must |
| NFR-8 | Core platform fully functional with no AI key/connection (rule-based planner fallback) | Must |
| NFR-9 | API keys never reach the frontend | Must |

## Excluded
Live flood prediction; real sensor/weather/emergency-system integration; real dispatch; real payments/donations; real personal data; native apps; multi-language `[Post]`. Recovery exclusions (user-decided): advanced analytics, financial compensation processing, automated damage prediction.

## Role permissions [PROPOSED] (R read · C create · U update · V verify/publish · — none)
| Object | Citizen | Government | Rescue/NGO | Donor |
|---|---|---|---|---|
| Official alert | R | C U V | R | R |
| Help request (incl. PII) | C, R/U own | R, V | R, U status (assigned) | — (only de-identified need) |
| Field report | C own (R own) | R V | C R U | — |
| Shelter | R (verified only) | R U V | R, U capacity | R (verified) |
| Assignment | R own status | R | C U | — |
| Need (de-identified) | — | R V | C R | R (verified only) |
| Pledge | — | R | R | C, R own |
| Distribution/recovery update | R (own area) | R | C U | R (linked pledges) |
| Damage report (FR-10a) | C, R own | R V | C R U | — (aggregate only) |
| Recovery need (FR-10b/d) | R (own area, de-identified) | R V | C R U | R (verified only) |
| Planner output | R (citizen-safe view) | R (full) | R (ops view) | R (needs summary) |
Enforcement: server-side (RLS or equivalent), not UI only. Dispatch/assignment is a human action; planner can only *suggest*.

## Connected workflows (states → who triggers)
1. **Alert:** draft → published(by Gov) → updated/withdrawn; verification: unverified/verified (Gov).
2. **Help request:** saved on device → pending sync → received → under review (NGO) → verified (Gov/NGO) → assigned → resolved.
3. **Shelter:** listed → verified (Gov) → capacity updated (NGO); shown to citizens only when verified + fresh timestamp.
4. **Need → pledge → distribution:** need created (NGO) → verified (Gov) → pledged (Donor) → distributed (NGO) → confirmation visible to donor.
5. **Planner:** reads current incident context → structured output → human review flag → any action requires authorized user.

## Acceptance criteria (Must items)
| ID | Acceptance criteria (testable) |
|---|---|
| FR-1 | 4 roles log in to distinct dashboards; each shows the same active incident name and a persistent SIMULATED banner |
| FR-2 | Gov publishes alert with all 4 fields; alert appears on citizen dashboard without reload-by-hand beyond defined refresh `[latency target N: set at approval]`; edit shows "updated" timestamp |
| FR-3 | Citizen sees only verified shelters; submits request; sees status badge that changes after NGO update |
| FR-4a | NGO changes request status and shelter capacity; both reflect for Gov/citizen within the same refresh window |
| FR-5 | Donor pledge can be traced in UI to need and its distribution status; unverified needs cannot be pledged |
| FR-6 | Output validates against schema: 3 sections; ≥1 evidence item referencing a source record id per recommendation; uncertainty field; human-review flag; no auto-executed action; invalid/absent AI → deterministic fallback with visible notice |
| FR-7/OF-1..3 | With network off, a request saves and shows "Saved on device"; on reconnect "Pending sync" → "Received" only after server ack; double submit creates one record |
| FR-8/TS-3 | Every scenario-derived view/record carries a simulated label; seed reset reproduces identical demo |
| FR-9 | 100% of listed requests/reports render a status badge (automated check) |
| FR-10a–e | Damage report submitted → NGO creates recovery need → Gov verifies → status moves through the 5 states with timestamps → donor pledges only to verified recovery need → pledge traceable to need and assistance status; unverified recovery needs not pledgeable |
| FR-12 | 4 demo accounts (one per role) documented; seed reset restores baseline; all data labeled simulated |
| NFR-6 | Core flows usable at 360px and 1280px widths (Playwright viewport checks) |
| NFR-7 | README lists local run steps and every env var (name, purpose, required?, sample placeholder); hosted URL reachable; local backup run verified from clean checkout |
| NFR-8 | With AI key unset or provider blocked, planner returns labeled rule-based output and all other flows work |
| NFR-9 | No API key string in client bundle or network responses (bundle/grep + network check) |
| TS-1 | Alert, AI guidance and user report use distinct labeled components (visual/automated check) |
| TS-5 | Donor and citizen accounts cannot read other citizens' PII (negative tests at data layer) |
| TS-6 | Shelter with unverified or stale status never shows "available" |
| TS-7 | Simulating AI failure, offline and empty data each shows a defined fallback message |
| NFR-1 | Keyboard-operable core flows; contrast checked; no critical axe violations `[tool proposed]` |

## Success measures [§10] → covered by
SM-1 → FR-2 AC · SM-2 → FR-9 AC · SM-3 → FR-4a AC (timed in demo) · SM-4 → FR-5 AC · SM-5 → FR-6 AC · SM-6 → OF AC.

## Performance targets `[PROPOSED]` — not measured, no achievement claimed
Percentile rule: report p50 and p95 over ≥30 runs per metric; **pass = p95 ≤ target**. Test conditions and payloads: `TESTING.md`. Internal latency (our code + our DB) is measured separately from external latency (AI provider, hosting network); AI budget below is end-to-end including fallback.

| ID | Metric | Target (p95) | Scope |
|---|---|---|---|
| PF-1 | Initial dashboard load (usable/interactive) | ≤ 3 s | internal, warm; cold start reported separately |
| PF-2 | Standard API response | ≤ 1 s | internal |
| PF-3 | Official alert propagation (publish → visible on citizen dashboard) | ≤ 5 s | internal |
| PF-4 | Help-request submission (online, to server ack) | ≤ 2 s | internal |
| PF-5 | AI planner response (end-to-end, incl. fallback if triggered) | ≤ 15 s | external provider portion reported separately |
| PF-6 | Rule-based fallback | ≤ 1 s | internal |
| PF-7 | Offline local save | ≤ 500 ms | device |
| PF-8 | Sync after reconnection (queue of ≤5 items to "Received") | ≤ 10 s | internal + network |
| PF-9 | Initial map render | ≤ 3 s | client; basemap/tile fetch reported separately |
