# AGENTS.md

Instructions for any coding agent. Canonical project guidance is in [CLAUDE.md](CLAUDE.md) — follow it; this file adds nothing that conflicts.

- Start with `HANDOFF.md`; requirements in `docs/REQUIREMENTS.md`, decisions in `docs/DECISIONS.md`.
- Stack is undecided: do not scaffold, install packages, or add dependencies until an ADR is Accepted.
- Safety/trust rules (simulated-data labeling, AI is advisory, offline sync honesty, PII protection) are mandatory; see `.claude/rules/trust-safety.md`.
- Verification conventions: `docs/TESTING.md`. Report only results you actually ran.
- Update `HANDOFF.md` when you finish. Don't commit/push unless asked.
