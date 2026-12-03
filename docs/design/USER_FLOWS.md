# User Flows (prototype)
All flows run on the shared synthetic store (`src/data/demo/store.ts`, localStorage). Each is covered by a Playwright test in `tests/e2e/prototype.spec.ts` unless marked.

## 1. Citizen asks for help (online)
Help → fill form (validation) → Review dialog → "Save and send" → status panel shows **Pending synchronization** → after ~0.9 s simulated ack: **Received by server as REQ-0xx** (never earlier) → My Requests lists it with Delivery = Received.
## 2. Citizen asks for help (offline)
Header toggle "Offline (simulated)" → banner → submit → button reads "Save on device" → status **Saved on device**, explicitly "not received" → Reconnect → auto-sync → Pending → Received. Failure path: Offline Queue → "Next simulated server response: Server error" → **Sync failed**, "Nothing was received", Retry; "Conflict" → keep server version / discard.
## 3. Government verifies (cross-portal)
Reports queue (new REQ appears under Pending) → Report details → Verify / Request clarification / Reject (note required for the latter two) → status + timeline + audit event updated → Citizen's Request details shows "Authorized staff verified this request." *(test: verifies REQ-003)*.
## 4. Rescue assignment (human decision)
Rescue → Create assignment → only verified, unassigned reports and available teams are offered → authorization checkbox required → assignment `proposed`; report becomes `assigned` → Assignment details lets the prototype play the team (accepted → en route → completed; completed frees the team and resolves the report) → every step audited. The planner never creates assignments.
## 5. Official alert
Alerts → Create → validate → live citizen preview → **authorization checkbox** → confirm dialog → published (or draft) → visible in the citizen Alerts list. *(test: publish blocked without authorization)*.
## 6. Shelter capacity
Government Shelters → Update → whole number ≤ capacity (error otherwise) → operational status recalculated (open / near full / full) → Citizen Shelter Finder shows "Possibly outdated" if older than 6 h and never "space" unless verified + fresh.
## 7. Recovery
Citizen files a damage report (same form component) → Government Recovery: verify need → advance assistance status (forward only; needs verified need) → Citizen Recovery shows progress stepper.
## 8. Planner
Generate → loading skeleton → three sections with evidence chips, uncertainty, mode tag, human-authorization banner; "Simulate AI unavailable" → rule-based fallback (labeled); fallback engine + unavailable → unavailable state. *(test: AI label, 3 sections, fallback)*.
## 9. Notifications
Bell count → Notifications → tabs (All/Unread/Read), mark one/all read → count updates.
