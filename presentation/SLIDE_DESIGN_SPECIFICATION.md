# Slide design specification

- **Format:** 16:9 (13.333 × 7.5 in), 24 slides = 20 specified slides + 4 appendix (A1 feature status, A2 evidence limits, A3 references, A4 screenshot provenance). Editable PPTX built with python-pptx; native, editable charts on slides 3 and 4; tables on slides 7 and A1; shapes (not images) for cards, chips, lifecycle and the institutions flow.
- **Palette (from `design/tokens/tokens.json`, working tokens, not an approved brand kit):** navy #0B2942, action blue #1764B0, critical #B91C1C, warning #B45309, success #15803D, info #0369A1, background #F6F8FA, text #0F172A, secondary text #5B6B80; amber #FFB800 for the SIMULATED chips (same family as the product banner).
- **Typography:** Calibri for portability (product font Inter may be missing on the presenting machine). Titles 28 pt bold navy; body 13–17 pt; source line 10 pt grey; footers 10 pt. Screenshot text is illegible by design at slide size; each screenshot slide carries a readable takeaway.
- **Structure per slide:** action title (one line), one visual or chart, at most three cards of ≤4 bullets, a source line (`Source: …`), footer with slide number. Slides with product screens carry an amber "SIMULATED DATA/ZONES/OUTPUT" chip.
- **Colour meaning:** red = harm/gap/open items; blue = system/covered; green = built/verified; amber/orange = caution/unverified.
- **Charts:** native PowerPoint columns with data labels; axis starts at zero; one series per chart; damage/loss/need coloured differently to prevent adding them.
- **Honesty devices:** "Not verified" in orange in the comparison table; "[PROPOSED]" on roadmap; explicit "what FloodShield is not" panel; status chips on portals.
- **Images:** only project screenshots (`assets/actual-screenshots/`, 1440×810 demo captures), a map from bundled HDX boundaries, and generated charts/diagrams. No stock photos or disaster imagery; none are licensed or needed. The logo is a working mark.
- **Accessibility:** text contrast follows the product tokens (checked by the repo's token-contrast tests for the product, not re-measured for the deck); minimum body 13 pt; colour never the only signal (labels accompany chips). Not audited with a screen reader.
- **Speaker notes:** embedded in the PPTX and exported to `SPEAKER_NOTES.md`.
