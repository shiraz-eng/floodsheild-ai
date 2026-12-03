# MVP Scope
Planning assumption: one developer supported by Claude Code. Deadline unconfirmed — milestones are dependency-based (`ROADMAP.md`). Priority: a complete end-to-end demo across all four modules and roles. IDs refer to `REQUIREMENTS.md`.

## In MVP (all four modules, all four roles)
- **Prevention & Early Warning:** FR-2 (alerts, verification), FR-8 (simulated map).
- **Citizen Safety & Guidance:** FR-3, FR-9, FR-7/OF-1..3 (offline).
- **Government Rescue & Relief:** FR-4a, FR-11 (shelter verification, floodwater reports — lite), FR-5 (needs/pledges).
- **Recovery & Resilience (user-approved thin slice):** FR-10a damage reporting · FR-10b needs assessment · FR-10c assistance status tracking · FR-10d verified recovery needs · FR-10e recovery pledges (reuses FR-5).
- **Cross-cutting:** FR-1, FR-6 (planner + rule-based fallback), FR-12 (demo accounts), TS-1..7, NFR-1..3, NFR-5..9.
- **Lite / Should if time:** FR-4b (simple volunteer/resource list, field reports), OF-4 conflict UI polish.

## Post-MVP
FR-4c routes · FR-10f follow-ups/resilience planning · richer conflict resolution · push/SMS · i18n · analytics.

## Excluded
Live prediction; real emergency/sensor/weather integrations; real dispatch; real payments or donations; real PII; native apps. Recovery: advanced analytics, financial compensation processing, automated damage prediction.

## Demo scenario → requirement map (brief §8 + recovery)
| Step | Reqs |
|---|---|
| Gov publishes simulated alert | FR-2, TS-1..3 |
| Citizen views alert, requests help (offline-capable) | FR-3, FR-7, OF-1..3, FR-9 |
| NGO reviews/updates request; shelter capacity checked | FR-4a, TS-6 |
| Donor pledges to verified need | FR-5 |
| Planner summarizes known / do now / needs human confirmation (AI or labeled fallback) | FR-6, TS-4, NFR-8 |
| Recovery: damage report → need → verified → assistance status → recovery pledge | FR-10a–e |

## Cut order if time runs short
OF-4 polish → FR-4b → FR-11 lite items → map polish → FR-10c granularity (collapse to 3 states). **Never cut:** TS-1..7, simulated labeling, offline honesty, planner fallback, any of the four modules' core slice, demo accounts.

## Resolved scope conflicts
- Recovery had no item in brief §7 → thin slice approved by user (FR-10a–e).
- Routes demoted to Post (not in brief MVP list).
- Hosted + local-backup demo is MVP scope (NFR-7), not a stretch goal.
