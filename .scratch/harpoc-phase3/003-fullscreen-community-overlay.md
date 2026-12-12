# Full-screen community and clean overlays

Status: ready-for-human

Implement the requested full-screen 2D community view with compact controls floating above it. Remove persistent prototype/evaluation copy and repetitive overlay controls. Preserve the 1x default camera and pinch controls.

## Acceptance evidence

- Community renderer fills the app viewport behind safe-area overlays.
- Main controls remain accessible and do not block the map outside their own hit areas.
- Resident chips are replaced by the Find flow; unavailable actions stay hidden.
- Prototype/security disclaimers and repetitive evaluation copy are absent from the normal screen, Find dialog and customization header.
- The isolated APK builds and installs; device captures show the initial map, Find dialog and selected-resident controls.
- Fixture labels remain distinct, and larger resident sets start within a safe interior margin.
- Focused fixture/simulation checks pass and TypeScript passes.

## Current evidence

`app/index.tsx` renders the map edge-to-edge within the app viewport and overlays a compact title, pack/credits controls and Find/Home actions. The resident-chip row and persistent footer/hints are removed. Search and customization copy no longer calls the UI a prototype, fictional demo or in-memory editor. The selected state shows a service/account card and contextual Style action.

On 2026-12-12, the final small-fixture APK built, installed and was captured on the authorized phone. Private screenshots under `.tmp/phase3/evidence/fixtures/` show the default full-screen layout, Find modal, keyboard-open results and selected-resident state. TypeScript passes; the focused fixture and simulation suites pass 14/14.

P3-M4 and P3-M5 remain partial: dense, empty and shared-home framing need a fresh review; physical pinch and enlarged text are unverified; Add, Settings, Lock and a dedicated account list remain absent.
