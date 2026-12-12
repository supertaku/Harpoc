# M3-B — Deterministic resident simulation core

Status: ready-for-human

## Expected behavior

Create a pure simulation over resident IDs, map-pixel positions, directions, and behavior state. Support autonomous wandering, walking along M3-A paths, and random idle pauses. Seed random choices so the same initial state and elapsed-time inputs produce the same outcomes. Advance movement using explicit elapsed time, never an internal timer or wall clock. Reject or recover from paths that enter blocked cells. Keep family-aware movement out of this milestone until the family domain model exists.

Simulation types contain no service labels, account IDs, credentials, keys, media paths, or vault state. The renderer may join simulation IDs to display-safe resident data outside this module.

## Files

- `src/engine/simulation/types.ts`
- `src/engine/simulation/simulateResidents.ts`
- Focused tests are owned by the test-engineer phase under `tests/simulation/`.

## Dependencies

- M3-A navigation grid and pathfinding.
- Stable `WorldMap` coordinate and bounds contract.

## Validation

- Verify seeded determinism, idle-to-walk and walk-to-idle transitions, elapsed-time movement, direction updates, path completion, and obstacle-safe recovery.
- Verify large elapsed-time inputs do not create unbounded catch-up work.
- `npm run typecheck` passes.

## Handoff

Implementer owns the pure simulation module only and does not run tests. Test-engineer writes/runs focused tests; tech-lead reviews before M3-C integration.

## Implementation handoff

Implemented `createResidentSimulationContext`, `createResidentSimulationState`, and `simulateResidents` in the owned files. State contains only resident ID, map-pixel position, direction, behavior profile/state, plus a replayable random seed. Seeded idle durations and destination choices are deterministic; walking follows A* tile-center paths and updates direction. Invalid starting positions snap to the nearest walkable tile center. If a remaining waypoint becomes blocked under an updated context, the simulator replans or returns the resident to idle without entering the blocked cell.

Each call processes at most 100 ms, four route searches across the world, and eight waypoints per resident; any extra elapsed time is intentionally discarded, so callers should stop stepping while the app is paused. `ResidentBehaviorProfile` configures movement speed and idle duration. No clock, timer, UI, account metadata, secrets, or family behavior is used.

The shared strict TypeScript check passes with these files present. Focused Jest passes: 1 suite, 8 tests. Before remediation, the new regression failed after four earlier residents exhausted the route-search budget; a later walker reached a valid waypoint before encountering a blocked one, but the branch returned the original snapshot and discarded that progress. The branch now returns accumulated position, direction, path, and waypoint index while still refusing to enter the blocked cell. The regression asserts the retained position, direction, and waypoint index. Tech-lead re-review confirmed the fix and approved M3-C, which remains gated on M2 renderer conformance work.
