# Speaker notes

Extracted from the notes embedded in `FloodShield_AI_Competition_Deck.pptx` (identical text). Say 'simulated' whenever a screenshot is on screen.

## Slide 1: FloodShield AI (title)

Open slowly. FloodShield AI is a prototype for coordinating flood response: citizens, government, rescue and NGO teams, and donors in one auditable workflow. Say plainly at the start that everything on screen is simulated scenario data and that this is not a live emergency system.

## Slide 2: When Every Second Matters

In 2022, UNDP's post-disaster needs assessment summary says the floods affected 33 million people. At that scale the hard part is not only forecasting. It is knowing who needs help, where it is safe to go, and who is authorised to act. Those three questions frame the rest of the talk.

## Slide 3: Pakistan's Flood Crisis

Three events, each with its own date and scope. 2010: ADB reported about 20 million affected and some 1,600 killed. 2022: UNDP reported 33 million affected and more than 1,730 deaths at the time. 2025: as of 6 October, 1,037 deaths and more than 6.9 million affected via OCHA. These come from different reporting dates, so I am showing them side by side, not ranking them.

## Slide 4: Human and Economic Cost

Careful here. The assessment separates damage, economic loss and recovery need. Damage exceeds 14.9 billion US dollars. Economic loss is about 15.2 billion. Recovery and reconstruction needs are at least 16.3 billion and are a forward estimate. The headline 'over 30 billion' is damage plus loss only, so I do not add the need to it. Housing, agriculture and livestock, and transport and communications took the largest sector damage. The poverty figure is a projection.

## Slide 5: Geographic Vulnerability

Sindh bore close to 70 percent of total damages and losses in 2022. World Weather Attribution reports that five-day maximum rainfall over Sindh and Balochistan was about 75 percent more intense than it would have been without 1.2 degrees of warming, and sixty-day Indus basin rainfall about 50 percent, but these are observed trends with large uncertainty. Models show a smaller change and WWA says the overall role of climate change cannot be quantified. In 2025 the deaths were concentrated elsewhere: Khyber Pakhtunkhwa 509, Punjab 322, Sindh 90. Flood risk is national.

## Slide 6: How Disaster Management Works Today

This is a simplified view from the NDMA and Flood Forecasting Division pages I read. PMD's Flood Forecasting Division produces forecasts and warnings and disseminates them to federal and provincial organisations and media. NDMA is the federal lead agency, runs the National Emergency Operations Centre, and coordinates the federal emergency response. Provincial authorities are described by NDMA as bodies it helps establish and assists. I am not claiming detailed PDMA duties or the statutory text; I did not verify them.

## Slide 7: Existing Solutions

This table records what each system says about itself. Google Flood Hub forecasts river floods up to seven days and urban flash floods up to 24 hours; whether Pakistan is covered was not stated on the pages I read, so it says Not verified. NASA and Copernicus provide satellite flood imagery and mapping. GDACS provides disaster notifications and a coordination platform; its overview page does not mention floods. ReliefWeb is OCHA's information service. None of these pages describes a request-to-response workflow for citizens, which is what FloodShield is for. That is not proof no such system exists.

## Slide 8: The Research Gap

Here is the gap we identified, stated carefully. In the sources I read, tools cover forecasting, satellite mapping and information sharing. I did not find a single workflow that connects citizen help requests, official warnings, verified shelters, responder assignment, donor pledges and recovery, with AI advice kept separate and human-authorised. A 2025 systematic review also warns that AI flood tools can transfer poorly, lack participatory design and exclude marginalised people. This is a gap in coordination workflow as I found it, not a claim that nothing like it exists.

## Slide 9: Introducing FloodShield AI

FloodShield AI is a coordination platform for four groups: citizens, government, rescue and NGO teams, and donors. Three design rules matter most. Official warnings, AI guidance and user reports are kept visibly and structurally separate. AI is advisory and dispatch needs human authorisation. Simulated data is always labelled as simulated. I will also say what it is not: no live feed, no prediction, no partnership.

## Slide 10: Four Connected Portals

Four portals share one scenario. Citizen and Government portals have full demo screens, shown here. Rescue and NGO and Donor workflows are built in real mode, but in demo mode those two portals are only deferred shells, and real mode has not been exercised in a browser against the development database. So I show them through their map views and describe their status honestly.

## Slide 11: Real Geographic Intelligence

The maps use real OpenStreetMap tiles and real OCHA and WFP province and district boundaries. The flood zones and shelters are synthetic, placed near real Sindh places for demonstration. They are not flood extents and not forecasts, and every map carries the label Simulated scenario data, real Pakistan geography. There is no live flood feed. Map and zone positions never include private request coordinates and no coordinates go to the AI.

## Slide 12: Designed Around Citizens

The citizen dashboard puts the official warning first, in its own visual class, then the actions people need: request help, find a shelter, safety guidance, the planner, and recovery. Shelters show whether space is reported and when it was last updated. A help request is shown as received only after delivery is confirmed. Offline-first behaviour is deferred and I do not claim it.

## Slide 13: Government Command Center

Government staff see incidents, pending reports, active assignments and operating shelters in one view, with the incident map and resource availability. The important rule is that verification, assignment and dispatch are authorised by a person on the relevant screen; the planner cannot take action. Every sensitive action is audited in real mode.

## Slide 14: Coordinated Humanitarian Response

Responders accept or decline assignments, update status and file field reports, and see request details only after accepting. Donors see verified, de-identified needs and can pledge; pledged and delivered quantities are kept separate. These workflows are built in real mode and covered by database tests, but they have not been run in a browser against the development database, and demo mode shows only deferred shells and the map views you see here. I am not claiming a live deployment.

## Slide 15: AI Flood Action Planner

The planner answers three questions: what is happening, what should we do now, what next. Every item links to evidence records and carries a confidence level; there is an uncertainty panel and a human authorisation banner, and the planner cannot take actions. When AI is unavailable the interface shows a rule-based fallback clearly labelled as not AI-generated. This screen is the demo's canned simulated output. In a live smoke test of the Gemini adapter, results were mixed: one usable, one invalid, one provider error, so reliability is not proven and the fallback is the safe path. It does not predict floods.

## Slide 16: From Warning to Recovery

Five stages. An official warning is published by authorised government staff. A citizen submits a help request. Government verifies it. A responder is assigned, accepts and completes the work. Recovery and relief follow. Each step is a state transition enforced in the database and logged. Status honesty: the database workflows are tested on an in-memory Postgres and applied to the dev project; the browser pages for the full chain have not been verified, and recovery and relief screens are incomplete.

## Slide 17: Technical Architecture

A Next.js 16 application with React 19 and TypeScript, Tailwind for styling, Supabase for Postgres, authentication and row-level security, and Leaflet with OpenStreetMap for maps. Authorisation is enforced on the server, never from client state. The AI planner is a provider-independent service with schema-validated output and a deterministic rules fallback; the Gemini adapter is optional and not proven reliable. Offline storage is deferred; the IndexedDB library is in the dependencies but unused. Deployment is not done.

## Slide 18: Security, Testing and Responsible AI

These are the recorded results from the Phase 11 security audit dated 2 December: 240 unit and component tests, 104 database tests, 44 Playwright demo tests passed with 50 skipped because they need real credentials, a clean pnpm audit, and a client-bundle secret scan with no matches. Fixes include a content security policy, HSTS and an AI per-user daily limit. I also state the open items: the Gemini API key and the demo password still need rotating by the owner, scanners such as ZAP and Semgrep were not run, MFA is not implemented, and Phase 10 QA is not done. This is a prototype audit, not a production-readiness claim.

## Slide 19: Impact and Roadmap

This slide is about alignment, not achievement. The design intent maps to SDG targets 3.d, 9.1, 11.5, 13.1 and 17.17, for example 11.5 on reducing deaths and people affected by disasters including water-related ones. There is no deployment and no measured impact. The roadmap is a proposal: finish real-mode verification and Phase 10 QA, apply the map migration with approval, resolve the AI provider decision, then offline support, then a pilot with willing partners. A government partnership is not claimed.

## Slide 20: Closing

Close on what is real: a working prototype with a clear design principle: coordinate, verify, respond, recover; with humans deciding. State again that data is simulated and that the next steps need partners. Thank the audience and invite questions.

## Slide 21: Appendix A1: feature status

Use this slide to answer 'is it real' questions. Left column is the feature, right is its honest status.

## Slide 22: Appendix A2: evidence status and limits

Be open about verification limits.

## Slide 23: Appendix A3: references (APA 7th; full list in research/)

Full references are in research/REFERENCES.md.

## Slide 24: Appendix A4: screenshot provenance and data labelling

All screenshots are demo mode with synthetic data; no credentials or personal data appear.
