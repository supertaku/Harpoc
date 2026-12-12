# M4-D — Integrate resident selection and dragging

Status: ready-for-human

## Expected behavior

Integrate the reviewed M4-C pure interaction model with the existing camera gestures and the renderer-owned resident simulation. Keep selected identity separate from simulation state. Use the active asset provider's manifest body bounds for hit testing. A valid drag commits a walkable tile-center position to the existing resident ID; an invalid drop restores the drag-start position. A simple tap selects without snapping or moving the resident.

### One-pointer ownership

- Decide ownership at the initial pointer-down in `worldTouchArea` local layout coordinates, before applying camera deltas. Use the current camera and latest position-only resident snapshots from `onResidentPositionsChange`.
- Keep the current `{ id, position, hitBounds }` targets in a UI-thread-readable shared value and update their positions with the latest renderer snapshots. Resolve hit bounds from the active registry on the JS side; only the small target records cross into gesture worklets.
- Build the current map's `NavigationGrid` once in the app and keep it UI-thread-readable for `finishResidentDrag`; use the existing normalized map and grid builder.
- If `hitTestResident` finds a resident, set `resident-drag` ownership, select that ID, and start `beginResidentDrag`. Do not write camera movement while this owner is active. Update only that resident's temporary drag preview through `moveResidentDrag`.
- If the hit test misses, set `camera-pan` ownership and preserve the existing bounded one-finger pan.
- A touch over a resident that ends before Pan activates is a selection only: call `cancelResidentDrag`, clear any preview, and leave the simulation position unchanged. Only an activated resident drag may call `finishResidentDrag`.
- Clear ownership when the full pointer sequence ends or is cancelled. Keep the selected ID after the gesture ends.

### Manifest hit bounds

Resolve `character.body.standard` through the active provider registry and derive the target with `residentHitBoundsForAsset(definition, 1)`. Both current development packs declare a 16×32 body frame, anchor `{ x: 8, y: 30 }`, and no `collisionBounds`. The resulting anchor-relative target is `{ x: -8, y: -30, width: 16, height: 32 }`. Verify this exact visible-frame fallback is used. Do not invent or enlarge a hit area; a later pack may supply its own manifest bounds.

If the active provider has no resolved body definition, omit resident hit targets and retain blank-space camera pan. Keep hit-test data limited to `ResidentInteractionTarget` (`id`, `position`, `hitBounds`).

### Pinch takeover

- A second pointer changes ownership to `pinch` immediately. Pan and resident drag stop writing; if a resident drag was active, cancel its preview back to its captured start position and send that position through the renderer's position command before resuming simulation, while retaining selection.
- Pinch ownership remains sticky until the full multi-pointer sequence ends. If one finger remains after the other lifts, do not resume one-pointer pan or drag during that sequence; wait for a fresh gesture.
- Preserve the current focal-point calculation: capture the current camera and world point under the pinch focal coordinates at pinch start, clamp `start.zoom * event.scale`, derive translation from that captured world point and the current focal point, then clamp camera bounds. The pinch owns all camera writes for its active sequence.

### Simulation commit and preview

- Keep `CommunityMapRenderer` as the simulation owner. Its existing `onResidentPositionsChange` remains a position-only output for focus and hit testing; do not use it as a write command.
- Add position-only renderer inputs for the temporary drag preview and the latest committed position command, reusing the existing `{ id, position }` shape. The renderer overlays the preview only for the matching resident and consumes each new position command once.
- Pass `simulationActive={simulationActive && !residentDragActive}` while a resident drag is active so snapshots cannot overwrite the drag-start position. Blank-space pan does not pause simulation. Keep drag preview publication bounded to the renderer's existing 30 Hz snapshot cadence or an equivalent shared-value drawing path; do not add per-move React state renders.
- Add a pure `relocateResident(state, id, position)` operation in `src/engine/simulation/simulateResidents.ts`. It updates only the matching Resident, preserves its ID, direction, random state, and all other Residents, and clears its old route into an idle behavior using that Resident's minimum idle duration. An absent ID returns the input state unchanged.
- On release of an activated drag, pass the result from `finishResidentDrag` as a position command: a committed result places the Resident at the valid walkable tile center; an invalid result sends the captured start position to recover even if a simulation tick was already in flight. Use a fresh command object for each drop, keep it stable until the next command, clear preview, then resume simulation after the renderer applies it. Do not change or recreate Resident identity or appearance data.

### Accessible selection

- Use one app-level `selectedResidentId` for resident drag selection and the existing accessible `residentShortcuts`. A shortcut selects the same Resident and keeps the current bounded camera focus action.
- Show a small selected-Resident text surface beside the existing shortcuts. Use only the existing display-safe service label (`serviceName`/`badgeLabel`), expose button selected state, and call `AccessibilityInfo.announceForAccessibility` once when the selected ID changes (not during drag-preview updates). Keep IDs, family data, credentials, and vault state out of labels and renderer props.

## Files and interfaces

- `app/index.tsx` — build one `NavigationGrid` from `COMMUNITY_MAP`, resolve active-provider hit bounds, keep the latest positions and selected ID, route one-pointer gestures, give pinch takeover exclusive ownership, expose the selected label and existing non-gesture shortcuts, and pass preview/position commands to the renderer.
- `src/engine/renderer/CommunityMapRenderer.tsx` — accept `residentDragPreview?: ResidentPositionUpdate | null` and `residentPositionCommand?: ResidentPositionUpdate | null`; pause simulation during a drag, apply each new command object once before simulation resumes, immediately publish its snapshot, and render the temporary preview without changing the stable ID or appearance. Both props use the existing position-only `{ id, position }` shape.
- `src/engine/simulation/simulateResidents.ts` — add `relocateResident(state, id, position)` for a position commit that cancels the previous route.
- `src/engine/interaction/residentInteraction.ts` — add Reanimated worklet directives only to the pure hit-test/drag functions and their pure dependencies needed by UI-thread gesture callbacks; keep the existing M4-C interface and avoid a second hit-test implementation.
- `src/engine/camera/geometry.ts` — mark `screenToWorld` worklet-safe for the UI-thread M4-C hit/drag calls; keep the current screen/map transform convention.
- `src/engine/interaction/communityGestureOwnership.ts` — new small pure, worklet-safe owner transition helper: `startGestureOwner(pointerCount, residentHit)`, `updateGestureOwner(owner, pointerCount)`, and `endGestureOwner()`, for `idle`, `camera-pan`, `resident-drag`, and sticky `pinch` states.
- `tests/interaction/communityGestureOwnership.test.ts` — test-engineer owned ownership and pointer-sequence tests.
- `tests/simulation/simulateResidents.test.ts` — test-engineer owned relocation tests.

No new selected-label component is needed; use the existing app shortcut layout unless the implementation demonstrates a reusable component.

## Dependencies and assignment order

- M2 issues 0014 and 0015 provide the safe renderer input contract and the bounded camera/focus implementation.
- M3 issue 0007 must finish simulation integration and review before this issue.
- M4 issue 0008 animation catalog and issue 0010 interaction model must be complete and reviewed before this issue.
- M4 issue 0009 animation renderer integration also owns `CommunityMapRenderer.tsx`. Finish its implementation, focused tests, and tech-lead review before assigning this issue. Do not run 0009 and 0011 developers concurrently.
- **Execution gate:** do not hand this issue to an implementation agent until 0007, 0009, and 0010 are implemented, tested, and reviewed. This file ownership/order is part of the task plan.

## Acceptance checks

- AC1: At one pointer, a hit on the manifest body target selects/drags only that Resident and does not pan; a miss pans the camera; a tap selects without moving or snapping the Resident.
- AC2: Hit testing uses the active provider's body definition and scale 1. For current packs it uses the verified `{ x: -8, y: -30, width: 16, height: 32 }` visible-frame target.
- AC3: Drag preview follows the grabbed point and remains bounded in its render updates. A valid drop updates the existing simulation record by ID at the walkable tile center and cancels its prior route. An invalid drop restores the captured position. Other Residents and their positions remain unchanged by the command.
- AC4: The second pointer cancels an active drag preview and restores its start position in simulation before resuming it, gives pinch exclusive camera ownership, preserves focal-point zoom and clamping, and prevents pan/drag from resuming until all pointers are released. The ownership helper tests show that pinch remains active when the count falls to one and resets only when the full sequence ends.
- AC5: Accessible shortcuts and the selected text surface update the same selected ID as gesture selection. A screen reader can select by shortcut and encounters the announced/displayed service label. Labels use only service display text; the renderer and interaction input types carry no account, family, credential, or vault fields.
- AC6: `npm run typecheck`, focused ownership/relocation tests, and Android Hermes export pass. Add focused tests only for extracted pure seams; do not add brittle tests coupled to Skia internals.

## Runtime validation and limits

Native gesture arbitration, touch slop, rapid second-pointer takeover, screen-reader announcement behavior, and visual touch-target usability require an Android/iOS development build and device. The current environment has no native build/device evidence; report those checks as pending. Do not describe them as verified by Jest or Hermes export.

## Handoff

After the execution gate clears, one implementation agent owns the files above and does not write or run tests. The test-engineer owns the listed focused tests and build checks. Tech-lead review follows, then document-writer updates M4 evidence and limitations. No credential or vault work is part of this issue.

### Implementation handoff

- Implemented one-pointer hit/pan ownership, resident drag preview and position commands, sticky pinch takeover, selected shortcut state, display-safe selected text, and selection announcements.
- The app resolves `character.body.standard` through the active registry, derives manifest hit bounds at scale 1, and omits targets when no body definition resolves. The current manifests use the visible-frame fallback `{ x: -8, y: -30, width: 16, height: 32 }`.
- The renderer applies each new position command once through `relocateResident`, publishes the resulting position snapshot, overlays only the matching preview, and acknowledges application before the app resumes simulation.
- Added `relocateResident` to cancel the moved Resident's old route into its minimum idle duration while preserving the Resident ID, direction, random state, and all other Residents.
- Implementation agent did not edit or run tests, typecheck, or Android export. Test-engineer validation remains next; native gesture arbitration, rapid pinch takeover, visual touch target usability, and screen-reader behavior remain pending a development build and device.

### Test-engineer verification

- Added focused tests for single-pointer owner assignment, second-pointer pinch takeover, sticky pinch ownership until full release, and `relocateResident` route reset, minimum idle duration, identity/direction/random-state preservation, unchanged other Residents, and absent-ID no-op behavior.
- `npm test -- --runInBand tests/interaction/communityGestureOwnership.test.ts tests/simulation/simulateResidents.test.ts` — **2 suites, 15 tests passed**.
- `npm run typecheck` — passed.
- `npx expo export --platform android --output-dir .tmp/android-export-m4d` — passed using workspace-local `TEMP`/`TMP`/`TMPDIR` and Expo home with telemetry/offline enabled; **1,940 modules, 54 assets, 4.6 MB Hermes bundle**.
- These checks were run after implementation; no pre-implementation red run was available. Native gesture arbitration, rapid pinch takeover, visual touch-target usability, and screen-reader announcements remain unverified without a development build and device.

### Tech-lead review

- Spec review found no missing, partial, incorrect, or out-of-scope behavior against the static acceptance criteria. Manifest hit bounds, pointer ownership, activated drag/restore behavior, pinch takeover, position-only renderer inputs, and display-safe selection are implemented as specified.
- Standards review found no hard Harpoc rule violations. A low-confidence duplicated camera-clamp formula exists between the UI-thread helper in `app/index.tsx` and pure geometry helpers in `src/engine/camera/geometry.ts`; this predates M4-D's camera behavior and was not treated as an M4-D finding or changed here.
- The repository has no `.git`, so review scope was the files listed in this issue and the recorded implementation handoff rather than a VCS diff.
- Focused tests, strict TypeScript, and Android Hermes export are recorded above. Native gesture arbitration, visual touch-target usability, and screen-reader announcements remain unverified without a development build and device.

Review outcome: no M4-D blockers; ready for human validation.

### Integrated M3–M5 tech-lead re-review

- Re-inspected the M3-C simulation integration, M4-A playback and catalog, M4-B renderer sheet loading/readiness, M4-C interaction model, M4-D gesture/worklet integration, and M5-A/B appearance pipeline against their issue acceptance criteria. No additional blockers were found in this issue's gesture and simulation behavior. The worklet remediation is present: pure leaf helpers in `residentInteraction.ts` are defined before exported worklets that capture them, and `screenToWorld` is marked worklet-safe.
- One Medium M5-B editor/resolver compatibility mismatch was found and recorded in issue [0013](0013-customization-preview-and-placeholder-options.md). It does not change the M4-D interaction finding above.
- Scope was reviewed from the issue-owned files because the workspace has no `.git` repository. Recorded focused/full Jest, typecheck, asset validation, and Hermes export evidence was inspected; this review ran no checks. Device gesture arbitration and screen-reader behavior remain unverified. No production or test files were changed.
- The independent final GPT-6.2 Sol review remains separate and pending.
