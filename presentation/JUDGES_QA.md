# Judges' Q&A (prepared answers; honest about limits)

Rule for every answer: say what exists, what is simulated, and what is not verified. Do not claim live data, prediction, a government partnership, or measured impact.

## Problem and research
1. **Why Pakistan and why now?** Official sources report 20 million affected in 2010 (ADB), 33 million in 2022 (UNDP) and more than 6.9 million in 2025 (OCHA via ReliefWeb). Flooding recurs, and coordination at the edge is where a prototype can help.
2. **Your cost slide shows three numbers. Why not one total?** The 2022 assessment separates damage (>USD 14.9 B), economic loss (~15.2 B) and recovery need (>=16.3 B). The need is a forward estimate, so adding it to damage and loss would double-count a different kind of quantity.
3. **Did climate change cause the 2022 floods?** WWA reports observed rainfall trends of about 75% (5-day, Sindh and Balochistan) and 50% (60-day, Indus) greater intensity, but states large uncertainty, models showing a smaller change, and that the overall role of climate change is infeasible to quantify. We do not claim causation.
4. **Where did your figures come from?** Every statistic is in `research/RESEARCH_EVIDENCE_REGISTER.csv` with date, scope, source and verification status. Some figures (2010 damage USD 9.7 B, NDMA 2022 final totals) are marked unverified and not shown on slides.
5. **Is this a systematic literature review?** No. It is a targeted, source-verified review; we say so in `RESEARCH_METHODOLOGY.md`.

## Existing solutions and gap
6. **Google Flood Hub already forecasts floods. Why build this?** Flood Hub is a forecasting service (river forecasts up to 7 days; flash-flood probability up to 24 h). FloodShield does not forecast. It coordinates requests, verification, assignment and recovery. Pakistan coverage of Flood Hub was not stated on the pages we read, so we mark it "Not verified".
7. **Why not just use ReliefWeb or GDACS?** They are information and alerting/coordination layers for the humanitarian community. We did not find a citizen-to-responder request workflow in the pages read; that is not proof none exists.
8. **How do you know the gap is real?** We do not claim proof. It is a gap identified in the pages we read; validating it needs interviews with NDMA/PDMA and NGO practitioners (not done).
9. **Could FloodShield consume Copernicus or NASA data?** Possibly; not built. It would need verified licences and an ADR. `[PROPOSED]`.

## Product and trust
10. **Is the data real?** No. Scenario data is synthetic and labelled simulated everywhere. Province and district boundaries are real (OCHA/WFP via HDX); flood zones and shelters are synthetic.
11. **Do you have live flood monitoring or prediction?** No. The planner states that no rainfall or river forecast is connected and no prediction is made.
12. **How do you separate warnings, AI and citizen reports?** Three content classes in the data model and UI, each labelled with source, timestamp and verification status.
13. **What happens when connectivity fails?** Offline-first is deferred. The demo simulates a queue but real offline support is not built, so we make no offline claim.
14. **Why does a help request say "received" only sometimes?** By rule, "received" appears only after delivery is confirmed by the database.
15. **Who can dispatch?** Only authorised staff on the relevant screen; the planner has no write path and cannot take actions.
16. **What about rescue and donor portals?** Workflows are built in real mode and tested on in-memory Postgres; demo mode shows deferred shells; they have not been run in a browser against the dev database.
17. **Is there a government partnership?** No. None is claimed.
18. **Is the logo your final brand?** No. It is a working mark (ADR-0024), not an approved brand asset.

## AI
19. **Which AI model do you use and does it work?** A provider-independent orchestrator with a Gemini adapter and a rules fallback. In the 2 Dec 2026 smoke test results were mixed (one usable, one invalid output after ~60 s, one provider error); reliability is not proven. The demo uses canned simulated output.
20. **What data goes to the model?** Serialised aggregates and verified records only: no names, contacts, exact locations, coordinates or user ids. Provider data-use terms remain `[UNRESOLVED]`; non-synthetic data must not be sent before review.
21. **How do you stop the AI giving unsafe advice?** Strict schema, validation, evidence links, uncertainty and a human-review flag, fallback on failure. We have not measured safety in the field; `docs/AI_EVALUATION.md` records what was tested.
22. **Could AI exclude vulnerable people?** The literature warns of this. We lack participatory design so far; it is a roadmap item and a stated limit.

## Technical and security
23. **What is your stack?** Next.js 16, React 19, TypeScript, Tailwind, Supabase (Postgres, Auth, RLS), Leaflet/OSM, Zod, Vitest, Playwright.
24. **What testing have you done?** Recorded 2 Dec 2026 (Phase 11): 240 unit/component, 104 database, 44 Playwright demo tests passing (50 skipped needing credentials), clean `pnpm audit`. Not re-run in Phase 13. Not done: ZAP/Semgrep/Gitleaks, MFA, real-mode browser tests, Phase 10 QA.
25. **Is it production-ready?** No. Deployment (Phase 12) and QA (Phase 10) are not done; two credentials still need rotating by the owner.
26. **How is authorisation enforced?** On the server and by database RLS and functions, never from client state or the proxy.
27. **Are OSM public tiles OK for production?** No. Their policy is for light use; production needs a separate provider decision.
28. **What about privacy?** Minimised PII, role-based access, no real personal data in the repo or screenshots; see `docs/security/PRIVACY_ASSESSMENT.md`.

## Impact and roadmap
29. **What impact have you had?** None measured; there is no deployment. We state alignment with SDG 3.d, 9.1, 11.5, 13.1 and 17.17 as design intent.
30. **What is next?** Complete Phase 10 QA and real-mode verification, resolve the AI provider decision, then offline support, deployment, and a pilot with willing partners `[PROPOSED]`.
31. **What would you need from the judges or partners?** Access to practitioners for validation, verified data feeds with licences, and a safe pilot context.
