# M3-C — Integrate resident simulation into the community

Status: ready-for-human

## Expected behavior

Replace the renderer's fixed character anchors with simulated residents seeded from the Tiled spawn marker and nearby walkable cells. Keep resident instances fictional and in memory. Advance the pure simulation with a bounded frame/tick loop, pause it while the app is backgrounded, and avoid a React render on every simulation step. Continue rendering only visible residents and preserve depth ordering. The world engine receives resident IDs and movement state only; presentation code may separately supply display-safe labels.

## Files

- `src/engine/renderer/CommunityMapRenderer.tsx`
- `src/engine/simulation/communityResidents.ts` only if a small fictional fixture is needed.
- `app/index.tsx` only if the current screen must pass non-sensitive display data.

## Dependencies

- M2-C renderer integration.
- M3-A navigation grid.
- M3-B simulation core.

## Validation

- A static source-level check confirms fixture data has no credential fields or real user information.
- Test-engineer verifies spawn parsing/initialization logic if extracted as a pure function.
- `npm run typecheck` and Android Hermes export pass.
- Device frame pacing and background lifecycle behavior remain unverified without a native build/device.

## Handoff

Implementer owns only the listed integration files and does not run tests. Test-engineer handles focused checks; tech-lead reviews the M3 slice and document-writer updates implementation status before M4 renderer work.

## Implementation handoff

- Added `communitySpawnPoint` and `createCommunityResidentSimulation` in `src/engine/simulation/communityResidents.ts`. The initializer builds navigation from the normalized Tiled map, uses the first spawn marker (or map center fallback), and assigns fictional IDs to nearest walkable tile centers with stable row-major tie-breaking. It returns only the nonsecret simulation context and state.
- `CommunityMapRenderer` now owns the simulation state in a ref and advances it from a `requestAnimationFrame` loop using actual elapsed time. The existing simulator caps each delta at 100 ms and path requests at four per step. Position snapshots are published to renderer React state at a maximum 30 Hz, not on every animation-frame simulation step.
- Static map and foreground tile plans are memoized independently from resident/object movement, so resident updates do not rebuild tile batches. Resident culling and depth ordering continue through `createSceneDrawPlan`.
- `app/index.tsx` pauses simulation when `AppState` is not `active`. Stopping the animation-frame loop and starting with a fresh timestamp on resume prevents background elapsed time from triggering a catch-up loop. The renderer sends only `{ id, position }` snapshots to a ref-backed focus handler, so movement does not cause parent-screen React renders.
- App-level fixture metadata remains fictional; the simulation receives only resident IDs, positions, and a south-facing initial direction. No credentials, account metadata, or vault state enter simulation.
- Developer did not write or run tests, typecheck, or Android export. Test-engineer should verify spawn/walkable seeding through `createCommunityResidentSimulation`, check the static fixture for fictional/nonsecret content, and run typecheck plus Android Hermes export. Native frame pacing and lifecycle behavior remain unverified without a device.

## Test-engineer evidence

- Added `tests/simulation/communityResidents.test.ts` for Tiled point/rectangle/tile spawn parsing, map-center fallback, deterministic seeded state, nearest distinct walkable tile centers, fully blocked maps, and the movement-only simulation snapshot shape.
- The implementation was complete before the test-engineer handoff, so a pre-fix red run was not available; the tests verify the finished public behavior.
- `npm test -- --runInBand tests/simulation/communityResidents.test.ts tests/simulation/simulateResidents.test.ts tests/pathfinding/navigationGrid.test.ts`: **3 suites, 21 tests passed**.
- Initial `npm run typecheck` found a missing `Vector2` type import at `app/index.tsx:116`; the implementation agent restored the import. The post-fix `npm run typecheck` passes.
- `npm test -- --runInBand tests/simulation/communityResidents.test.ts tests/simulation/simulateResidents.test.ts tests/pathfinding/navigationGrid.test.ts`: **3 suites, 21 tests passed** after the fix.
- `npx expo export --platform android --output-dir .tmp/android-export-m3c`: passed, bundling **1,936 modules**, 54 assets, and a **4.5 MB** Android Hermes bundle at `.tmp/android-export-m3c/_expo/static/js/android/entry-f508467675809676498ba77a4e93f11e.hbc`.
- Source inspection confirms the renderer loop pauses when `simulationActive` is false, restarts with a fresh `requestAnimationFrame` timestamp, advances the simulation using bounded elapsed time, and publishes resident positions at most 30 Hz. Tile batches are memoized separately from moving residents, and only `{ id, position }` is sent to the focus handler. The simulation state and fixture contain no account, credential, or vault fields. Native frame pacing and background lifecycle behavior remain unverified without a device.
- Restored the `Vector2` type import used by the existing pinch focal-point state after test-engineer reported the missing symbol. The focused suites, typecheck, and Android Hermes export recorded above were rerun on this final source state; the earlier request to rerun those checks is superseded.

## Tech-lead review

- No blocking findings. `createCommunityResidentSimulation` parses the first spawn marker (or uses the map center), chooses nearest walkable tile centers deterministically, and returns an empty state when all cells are blocked. M3-A/M3-B evidence establishes the navigation and seeded bounded simulation behavior on which this integration relies.
- Simulation receives only resident IDs, positions, and initial direction. Its state has movement fields only; the app callback publishes `{ id, position }`, while presentation metadata remains outside the simulation and renderer contracts.
- The RAF loop clamps elapsed time through `simulateResidents` (maximum 100 ms and four path searches per step), resets its timestamp on activation, and is canceled by effect cleanup. `AppState` pauses it outside `active` and removes its listener on unmount. Device lifecycle behavior remains unverified.
- Resident React state and position callbacks publish only after `1000 / 30` ms, while simulation state advances in a ref each RAF. The static map plan/tile nodes are memoized independently of moving residents. The app's ref-backed position callback gives focus controls the latest published positions without triggering parent React renders.
- Recorded focused suites (3 suites, 21 tests), strict typecheck, and Android Hermes export pass after the final `Vector2` restoration. Native lifecycle and frame pacing still require device validation. No production changes were made and no checks were run during this review.
