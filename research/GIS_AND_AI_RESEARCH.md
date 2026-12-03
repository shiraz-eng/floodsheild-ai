# GIS and AI in disaster management (RQ5)

## What the verified sources say
- **Satellite and GIS products exist for floods and are mostly activation- or analyst-oriented:** NASA LANCE provides near-real-time flood extent layers viewable in Worldview (S12); Copernicus EMS provides free satellite-based mapping for preparedness, response and recovery, activated by authorised users (S11).
- **AI forecasting exists at the hazard layer:** Google Flood Hub publishes AI-driven riverine forecasts (up to 7 days) and urban flash-flood probabilities (24 h) for governments, aid organisations and communities (S08, S09). It states that public forecasts are shown only at points with gauges whose accuracy can be verified, and that much of the world lacks reliable sensors (S09).
- **Cautions from the literature:** a systematic review of AI-driven urban flood adaptation (20 studies, 2014–2024; abstract read) reports that AI improves predictive precision and decision speed but its effectiveness depends on data quality, model transparency, digital inequality and institutional readiness; poor transferability across geographies; lack of participatory design; risk of algorithmic exclusion of marginalised communities (S16, E34). The review concerns urban adaptation and is not Pakistan-specific.
- **Early warning policy context:** Early Warnings for All aims at universal protection through multi-hazard early-warning systems and describes them as cost-effective; its page claims a nearly tenfold return on investment (S15; claim is the initiative's own, not independently checked).

## Implication for FloodShield's AI design (as implemented, not claimed beyond)
- The AI Flood Action Planner is **advisory only**: it consumes serialised context (aggregates and verified records, no names/contacts/exact locations/coordinates), outputs "what is happening / what to do now / what next" with evidence references, confidence and uncertainty, and a human-review flag; a rule-based fallback is labelled as such; there is no write path (`docs/AI_PLANNER.md`, `AI_SAFETY.md`).
- It does **not** predict floods. The demo states "No rainfall or river forecast data is connected; no prediction is made."
- Reliability caveat: in the live Gemini smoke test (2026-12-02) outcomes were mixed (one usable, one invalid output after ~60 s, one provider error); reliability is **not proven**; demo mode uses canned simulated output.
- Maps use real OCHA/WFP boundaries with synthetic flood zones, all labelled simulated.

## Limits of this review
Targeted, not systematic (see `RESEARCH_METHODOLOGY.md`). Only one peer-reviewed review abstract was read; further reading is recommended before any academic submission.
