# AI Planner safety controls
Enforced in code (`src/lib/ai/validate.ts`, `prompts/v1.ts`, `context-build.ts`) and tested (`tests/ai/`).
- **Advisory only:** no write path. A test asserts `src/lib/ai` imports no admin client/mutation services and only `get*/list*` reads. All output carries `humanAuthorizationRequired: true`; staff-directed or government-view recommendations are forced to require authorization.
- **Prompt injection:** record text is never trusted; the prompt marks data `untrusted`; strict schema rejects extra keys (injected "action" fields); instruction-override text, URLs, markup, phone-like digits rejected; citizen report text is not in the context.
- **Grounding:** model never supplies evidence metadata; every cited ref must exist in the supplied context; availability claims need a verified, fresh shelter (`availabilityClaim`).
- **Unsafe language rejected (not edited):** guarantees/promises (negation-aware), rescue/safety promises, claimed actions, dispatch commands, automatic operations, unsupported predictions.
- **Uncertainty:** may only be raised by the server (stale/missing/sparse data → higher), never lowered.
- **Role boundaries:** suggested actors must be within the role view; role comes from the session, never the request.
- **Failure:** every provider/validation failure → labeled rule-based fallback; never an unlabeled or partial AI result.
- **Known limits:** regex safety rules are heuristic and can miss novel phrasing; prompt injection cannot be fully excluded (defense = minimization + validation + no write access); limiter/cache are per-instance.
