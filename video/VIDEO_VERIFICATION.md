# Video verification (FloodShield_AI_Competition_Demo.mp4)

Measured with ffprobe/ffmpeg on `video/final/FloodShield_AI_Competition_Demo.mp4`:
- Re-rendered 2026-12-03 (second time, with the publish-alert scene; 295.000 s, 18.7 MB, mean -24.1 dB) after the map/shelter scenes: 295.000 s, 20.0 MB, mean volume -24.2 dB, same codecs (earlier cut superseded).
- Duration 295.000 s (limit 300 s); 1920x1080, 30 fps, H.264 yuv420p; AAC 48 kHz stereo; 18.7 MB; mean volume -24.1 dB, max -4.7 dB (audio present).
- Raw recordings (`video/raw/*.webm`): 8 at 1920x1080, mobile at 390x844 (native phone viewport, shown inside a montage, not stretched).
- Frames inspected visually (extracted at about 25 timestamps across all 12 scenes): research slides readable with source lines; real app UI readable; subtitles burned in at the bottom and readable; "SIMULATED DEMONSTRATION" banner visible on all app footage; no credentials visible (sign-in was done in separate unrecorded contexts; only masked session state reused).
- Not verified: full real-time playback review, playback in YouTube, audio-subtitle timing beyond sampled cues.

## Known limitations of this cut
- Synthetic Windows voice, no music (none licensed), no human narration.
- Narration does not always sync tightly with the on-screen action (e.g. the planner plan appears about 20 s into scene 10 while narration describes it from the start).
- Scene 5 shows the real-mode map workspace (search, province/district filters, boundary layer, layer toggles, shelter tooltip) recorded after migration 0011; it is sped up about 1.6x. Zones and shelters are synthetic (positions seeded for the demo).
- Scene 6 then shows request submission and tracking (about 1.4x) and the shelter finder and Sindh shelter marker (about 2.3x). The shelter list marks its occupancy update as out of date.
- Scene 6 now opens with the government drafting, authorizing and publishing a simulated official alert, then the citizen seeing it (sped about 1.9x); the published alert stays in the dev DB.
- The planner scene shows the labelled rule-based fallback (the AI provider errored), not a live AI answer.
- Relief distribution tracking was not recorded.
- The tagline "Predict. Prevent. ..." is brand text; the product does not predict floods, and the title card says so.
- Scene 1-3 and 11 reuse the Phase 13 research deck slides (`presentation/`), whose sources are in `research/`.
- Earlier 300 s draft (`video/render/FloodShield_AI_Demo_300s.mp4`) is superseded.
