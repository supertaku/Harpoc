# Phase 3 UI/UX findings

## Round 0 · Baseline · GPT-6.3 Astra

### R0-01

- **Evaluation round:** 0
- **Screen or user journey:** Community and interior navigation
- **Severity:** High
- **Observed problem:** The header leaves only “Cre…” of the trailing Credits action visible; the title nearly touches the demo-pack badge.
- **Evidence file:** `.tmp/phase3/evidence/baseline/first-launch.png`, `shared-home.png`
- **Why it matters:** The clipped action is not identifiable from the screen.
- **Recommended design improvement:** Compact the header, prioritize the current scene label and place secondary actions in a fully visible menu or row.
- **Expected outcome:** Header actions fit and remain easy to identify.
- **Verification method:** Repeat at the current width, a narrower width and enlarged text; activate each header action.
- **Confidence:** High

### R0-02

- **Evaluation round:** 0
- **Screen or user journey:** First launch and scene arrival
- **Severity:** High
- **Observed problem:** The launch frame shows a fountain without a visible resident or doorway, despite instructions to tap a doorway. In the home, bare flooring dominates and instructions cover the lower door.
- **Evidence file:** `.tmp/phase3/evidence/baseline/first-launch.png`, `shared-home.png`
- **Why it matters:** The map does not visually connect the named residents to an obvious place to visit. Persistence of the issue over time is not established.
- **Recommended design improvement:** Compose the plaza around a visible path, nearby residents and building entrance. Frame a furnished interior with a clear exit and move hints away from interactive scenery.
- **Expected outcome:** A user can see residents and destinations on arrival.
- **Verification method:** Capture seeded launch and arrival at 0, 2 and 5 seconds with small and normal fixtures; tap the exit.
- **Confidence:** High for captured frames; persistence unknown

### R0-03

- **Evaluation round:** 0
- **Screen or user journey:** Resident identification
- **Severity:** High
- **Observed problem:** The selected resident has a blank cream badge; its center is uniformly `#F3EBD2` over a 167 x 82 px area.
- **Evidence file:** `.tmp/phase3/evidence/baseline/shared-home.png`, `selected-community.png`
- **Why it matters:** Matching a character to a service requires looking away from the character. The exact rendering cause is still under investigation.
- **Recommended design improvement:** Show a short legible service label or a recognizable fallback, suppress empty badges, and retain an accessible native text equivalent.
- **Expected outcome:** A selected resident is distinguishable at a glance.
- **Verification method:** Inspect several residents at multiple zoom levels, including duplicate services, long labels and overlap.
- **Confidence:** High for the blank badge; cause unknown

### R0-04

- **Evaluation round:** 0
- **Screen or user journey:** Search and no-match recovery
- **Severity:** Medium
- **Observed problem:** The field and Close control shift by about 207 px (69 dp) between the result and no-match layouts. The keyboard leaves little room below three results. No clear-query action is visible.
- **Evidence file:** `.tmp/phase3/evidence/baseline/search.png`, `search-results.png`, `search-no-results.png`
- **Why it matters:** Results change the modal geometry while typing, and returning from no matches requires editing the query manually.
- **Recommended design improvement:** Anchor the field and Close control above the keyboard, give results a bounded scroll region and provide an accessible clear action.
- **Expected outcome:** The query remains stable while results change and the last result remains reachable.
- **Verification method:** Record one query sequence through zero, three and ten matches; select the last result with keyboard open; repeat with larger text.
- **Confidence:** High on geometry; medium on interaction impact

### R0-05

- **Evaluation round:** 0
- **Screen or user journey:** Resident shortcuts and primary actions
- **Severity:** Medium
- **Observed problem:** Visible shortcut outlines are about 28 dp high, Home about 36 dp, and Search/Close about 44 dp. Disabled Customize is the strongest filled surface. Actual hit bounds are unknown.
- **Evidence file:** `.tmp/phase3/evidence/baseline/first-launch.png`, `search.png`, `shared-home.png`
- **Why it matters:** Small visible controls may be harder to acquire, and the strongest cue initially points to an unavailable action.
- **Recommended design improvement:** Verify nonoverlapping 48 dp targets, emphasize available search and show Customize contextually after selection.
- **Expected outcome:** Available actions are visually primary and can be reached reliably.
- **Verification method:** Inspect accessibility bounds and press near adjacent control edges; check focus order and enlarged text.
- **Confidence:** High on visible dimensions; medium on touch risk

## Subjective design direction

Keep the amber selection ring, mint accents and dark readable surfaces. Shorten the location title, reduce outlined pills, widen the view of paths/trees/furnished rooms and show one concise contextual hint at a time. These are aesthetic preferences, separate from the observed clipping, absent launch cues and blank badge.

## Round 1 remediation checks

The final small-fixture APK is installed on the physical phone. The screenshots below are private, Git-ignored evidence under `.tmp/phase3/evidence/fixtures/`.

- **R0-01, header fit:** `small-final-default.png` shows the shortened Neighborhood title and complete Credits action.
- **R0-02, launch composition:** `small-final-default.png` shows the north house entrance, fountain landmark and several residents at 1x. The shared-home capture is `shared-home-final.png`; the return through its visible doorway is `shared-home-doorway-return.png`. Startup resident visibility is confirmed in the 2-second small-fixture capture; a zero-second frame may precede resident rendering.
- **R0-03, identity:** `search-last-selected.png` shows the selected Example Travel character with a legible service badge. Baseline empty badges are now suppressed.
- **R0-04, search:** `search-many-keyboard-kav.png` shows the query and Close control above the keyboard. `search-last-results-keyboard.png` shows later results after scrolling; `search-last-selected.png` confirms the final result can be selected.
- **R0-05, actions:** `small-final-default.png` shows 48 dp controls, a filled mint Search action, and subdued disabled Customize.
- **Zoom request:** initial zoom changed from 4x to 1x; pinch limits are 0.75x–5.25x. ADB could validate taps and scrolling but cannot produce a physical two-pointer pinch, so that gesture remains unverified on-device.

Normal (`normal-36-default.png`), dense (`dense-120-default.png`) and empty (`empty-0-default.png`) fixture captures use the same 1x camera. Dense search was exercised with the keyboard open: `dense-search-travel.png` shows matching results, `dense-search-last.png` reaches later results, and `dense-search-last-selected.png` returns to the community focused on the selected resident. Large-text and accessibility-tree checks, physical pinch verification and formal performance measurements remain outstanding.

## Round 1 independent review findings

GPT-6.3 Astra rechecked the remediation captures and left the following issues open. The source changes below are present, but device rechecks require an unlocked phone.

### R1-01 · High · Repeated account identities

- Dense search and selected context repeated labels such as “Example Travel / Work travel,” making residents hard to tell apart.
- Fixture account labels now include a stable per-service ordinal when services repeat; selection announcements and search result accessibility labels include both service and account. The redundant row of resident shortcuts was removed from the map.
- Unit coverage confirms unique service/account pairs in normal and dense fixtures. The result list and map badges still need visual review on the phone.

### R1-02 · High · Customize text contrast

- Astra measured enabled Customize text on its amber button at 1.35:1.
- Style now uses an amber outline and text over a dark surface. `fullscreen-overlay-selected.png` confirms the selected-state control; pressed-state and formal contrast verification remain pending.

### R1-03 · Medium · Empty-scene instructions

- The empty fixture offered a Home instruction while Home was unavailable.
- Persistent map instructions are removed; the empty scene now shows only “A quiet neighborhood / No residents in this scene.” The clean small-fixture launch was device-captured; the empty state still needs recapture.

### R1-04 · Medium · Dense starting positions

- The dense capture clustered residents around the fountain and entrance, creating badge overlap.
- Initial fixtures with at least ten residents now sample across the walkable map interior, leaving three tile widths at the map edge. A deterministic unit case checks spatial spread. The small-fixture capture shows a clear entrance and plaza; dense overlap still needs phone recheck.

### R1-05 · Medium · Shared-home framing

- The room occupied a small portion of the old map viewport.
- The map now fills the application view and overlays float above it. Whether this improves the room framing without making the character too small or hiding the door remains unverified.

The follow-up small-fixture device capture `fullscreen-overlay-final.png` shows the full-height community behind a compact title/pack/credits overlay and Find/Home actions. The redundant shortcut row and persistent demo disclaimer are absent. `fullscreen-find-modal.png` shows the cleaned Find dialog, and `fullscreen-search-travel.png` confirms keyboard-open results. `fullscreen-overlay-selected.png` shows the selected resident/account card with Find, Style and Home actions.

Round 1 rated the observed presentation 6/10 visual, 5/10 composition, 4/10 navigation and 5/10 readability. This covered only the partial baseline and is not an overall product score. Auth/credential/family/SSO journeys, physical gestures, accessibility, text scaling and performance still need evaluation.
