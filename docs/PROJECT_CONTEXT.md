# Project Context
Source: `docs/source/FloodShield_AI_Concept_Brief.pdf` (the brief states it is a concept, not proof of implementation; confirm architecture against the repo before claims).

## Problem
Fragmented flood information: residents unsure which warnings to trust or where help is; agencies/responders work from separate updates; shelters and needs hard to verify; donors lack visibility. The platform supports decisions — it does not replace responders or official authorities.

## Modules
1. **Flood Prevention & Early Warning** — official warnings, risk updates, preparedness, floodwater info; government publishes/updates alerts with source + timestamp.
2. **Citizen Safety & Guidance** — understandable warnings, precautions, verified shelters, help requests, status updates; usable under stress.
3. **Government Rescue & Relief** — incident overview, alert verification, rescue coordination, shelter oversight, relief planning, reported floodwater conditions.
4. **Recovery & Resilience** — recovery needs, damage/assistance reports, relief distribution records, follow-ups.

## Roles
| Role | Primary tasks |
|---|---|
| Citizens | Receive warnings, precautions, verified shelters; request help; follow status |
| Government/agencies | Publish alerts; verify reports/shelters; review risk; set priorities |
| Rescue teams & NGOs | Assignments, shelters, capacity, volunteers, resources, routes, field reports |
| Donors | View verified needs; pledge; follow distribution updates |

## Workflow
Official warning → Community awareness → Request & verification → Coordination → Support & recovery.

## AI Flood Action Planner
Answers three questions. Every recommendation shows evidence, confidence/uncertainty and whether human authorization is required; missing/unverified info is stated explicitly.

## Offline lifecycle
Saved on device → Pending sync → Received → Verified. Conflicts, duplicates and stale data handled visibly.

## Demo scenario
Gov publishes simulated alert → citizen views it and requests help → responder reviews/updates → shelter capacity checked → donor pledges to a verified need → Planner summarizes known / do-now / needs-human-confirmation. All scenario data labeled simulated.

## Positioning
Shared flood-response coordination concept (not just a warning app) with an evidence-aware AI planner and offline-first workflow.
