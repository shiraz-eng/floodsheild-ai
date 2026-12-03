# Cross-portal demo verification

Real-mode build, dev Supabase, synthetic data (see `DEMO_TEST_REPORT.md`). Records: request `d75956e1-4539-4372-a187-4bbd12e4e712` ("Simulated: Indus corridor, canal bridge, Zone North", 4 people).

| Step (brief) | Result |
|---|---|
| 1 Government publishes a warning | PASS: draft saved, explicit authorization tick, published (`11_alert_publish.webm`) |
| 2 Citizen views warning | PASS: the new alert appears in /citizen/alerts as OFFICIAL, published, verified, simulated (`12_alert_citizen.webm`) |
| 3 Citizen map + shelters | PASS (after migration 0011): shelter list and Sindh map with shelter tooltip recorded (`10_shelters.webm`) |
| 4-5 Citizen submits request; server acknowledgement | PASS: "Your request was received by the server" |
| 6 Government sees same request | PASS (Reports list, status Received/Unverified) |
| 7 Verify and assign (human authorization checkbox) | PASS: status history received → verified → assigned; assignment priority high, Proposed |
| 8 NGO receives assignment | PASS: only visible to Simulated Rescue Team Alpha |
| 9 NGO updates status | PASS: Accepted → En route → Completed |
| 10 Status visible elsewhere | PASS: citizen request list shows Resolved; government detail shows history |
| 11 Donor pledge | PASS: 20 cases pledged, Delivered 0. (Pledge is against the seeded water need, not tied to the Zone North request.) |
| 12 Relief tracking | NOT SHOWN (government relief / NGO distribution pages not recorded) |
| 13-15 AI Planner | PASS with labelled rule-based fallback; evidence, uncertainty and human-authorization flags shown; the plan cited the new request aggregate counts |

Limits: one continuous script did not run end-to-end in a single pass; the scenes were recorded in order against the same database (citizen → government → NGO → donor → planner). Earlier failed attempts and duplicate synthetic requests remain in the dev DB.
