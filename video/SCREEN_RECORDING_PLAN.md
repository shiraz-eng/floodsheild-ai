# Screen recording plan (OBS Studio)

Status: **not recorded.** This is the plan. Software not installed or tested in this session `[VERIFY]`.

## Setup
1. Build and serve demo mode locally: `NEXT_PUBLIC_DEMO_MODE=true` build and `next start` (README "Run locally"). Use a fresh browser profile; no signed-in accounts, bookmarks bar hidden, notifications off.
2. OBS: canvas and output 1920×1080, 30 fps (same as the edit project), MKV or MP4 with "Remux to MP4", bitrate ~12 Mbps, source = "Window capture" of the browser at 1920×1080 or a 1440×810 scaled up (the stills were captured at 1440×810, device scale 1).
3. Browser zoom 100–110%. Hide the OS taskbar if possible; close chat apps.
4. Mic: record voiceover separately in a quiet room (see CAPCUT_EDITING_GUIDE) rather than live commentary.

## Recording takes (match the scene table)
| Scene | Route | Actions | Notes |
|---|---|---|---|
| 4 | `/` | Hover each portal card | Banner visible |
| 5 | `/citizen`, `/citizen/shelters`, `/citizen/help` | Dashboard → Shelters → fill demo request → submit | Use only fictional text |
| 6 | `/government`, `/government/map`, `/government/reports` | Command center → map layers → open a report → verify | Simulated labels visible |
| 7 | `/rescue/map`, `/donor/map` | Short hold on each | Rescue/donor home pages are deferred shells in demo mode; do not show them as working |
| 8 | `/government/planner` | Generate → scroll → tick "Simulate AI unavailable" → Regenerate | Canned simulated output; no model called |

## Rules
- Each take 20–60 s, move the cursor slowly, pause 1 s on key labels.
- Never show `.env*`, terminals with keys, browser autofill, the Supabase dashboard, or real accounts.
- After recording, scrub each take frame by frame for credentials or private data before editing.
