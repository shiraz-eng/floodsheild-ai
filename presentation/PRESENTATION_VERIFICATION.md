# Presentation verification (Phase 13, 2026-12-02)

## What was actually checked
| Check | Method | Result |
|---|---|---|
| Deck builds | python-pptx 1.0.2 script (kept outside the repo in the session scratchpad) | 24 slides (20 specified + 4 appendix), 16:9 |
| Native charts | python-pptx inspection | 2 native, editable charts (slides 3, 4); 2 native tables (slides 7, A1) |
| Speaker notes | python-pptx inspection | present on all 24 slides |
| Rendering | LibreOffice 26.8 headless → PDF → PNG; every slide viewed (contact sheets and 2-up views) | Layout defects found and fixed: card header overlapping bullets (s9), chip overlapping slide number, text colliding with chart axis (s4), illegible figure footers (s5), overlapping screenshots (s15), clipped architecture-diagram text, two-line titles. Final render of all 24 slides re-inspected |
| PDF export | LibreOffice | 24 pages, `FloodShield_AI_Competition_Deck.pdf` |
| Forbidden-claim scan | regex over all slide text for live / real-time / predict / partnership / approved / offline | All hits are negations or limits ("not a live…", "no prediction", "no government partnership claimed", "deferred") |
| Screenshots | Local demo-mode production build + Playwright 1440×810; 0 console errors across 20 pages; viewed rescue/donor pages | Rescue and donor home pages are **deferred shells in demo mode**; deck shows their map views and says so |
| Statistics | Each traced to `research/RESEARCH_EVIDENCE_REGISTER.csv` | 2022 PDNA figures, 33 M, >1,730 deaths, Sindh ~70%, poverty projection: read from UNDP release (via built-in browser; fetch tool got 403). 2010: ADB newsletter PDF text. 2025: ReliefWeb disaster page (quoting ECHO/OCHA, IFRC). WWA wording read in full |

## Not verified / limitations
- **Not rendered in Microsoft PowerPoint.** Only LibreOffice rendering was inspected; fonts (Calibri) may be substituted there (Carlito) and PowerPoint spacing may differ slightly.
- **Draft MP4 exists (synthetic voice, see video/render/).** The video package also has scripts, guides and `SUBTITLES.srt` only. The 300 s timeline was verified arithmetically (10 scenes sum to 0:00–5:00; last subtitle cue ends 4:59.75; voiceover 565 words ≈ 1.9 words/s average, with scene pacing 1.5–2.4 w/s), not by recording.
- Voiceover pacing was not read aloud or timed by a person.
- Test counts (240 / 104 / 44) are the Phase 11 recorded results; **not re-run** in Phase 13.
- Primary documents not read: PDNA main report PDF, NDMA situation reports, NDMA Act 2010, 2010 World Bank release (URL 404; USD 9.7 B not used). NDMA 2022 final totals therefore not used; the ">1,730" figure is the UNDP release's own statement.
- Competition requirements (format, time limit, criteria) unknown; deck length and 300 s video follow the task brief only.
- Literature review is targeted, not systematic; only one peer-reviewed review abstract read.
- Accessibility of the deck (screen reader, contrast measurement) not audited.
- No judge approval, partnership, live monitoring, prediction or measured impact is claimed anywhere.

## Timeline check (video)
| Scene | Start | End | Seconds |
|---|---|---|---|
| 1–10 | 0:00 | 5:00 | 18, 27, 27, 23, 40, 50, 35, 42, 20, 18 = 300 |
