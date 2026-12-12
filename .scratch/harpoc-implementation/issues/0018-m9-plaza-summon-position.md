# M9-B — Select an available tile in the named plaza

Status: ready-for-human

## Scope

This is the map/simulation portion of a prototype-only M9 subset. It selects a location for an existing fictional Resident. It does not create Residents, retrieve accounts, open credentials, or complete M9.

## Expected behavior

- Find the configured named plaza in normalized `WorldMap` object layers using its zone object name/class and the existing map metadata; do not embed world coordinates in application code.
- Enumerate map tile centers that fall inside the plaza rectangle.
- Reject out-of-bounds or blocked tile centers using the existing `NavigationGrid` geometry and blocked-cell data.
- Reject tile centers occupied by another Resident. Exclude the target Resident from occupancy so a repeated summon can safely reuse its location when appropriate.
- Select deterministically, preferring tiles nearer the plaza center and breaking ties in stable row-major order.
- Return `null` if the named zone is missing/invalid or no valid available tile exists.
- Accept only the map, navigation grid, target Resident ID, and current Resident IDs/positions. Keep service/account labels, credentials, and vault state out of this module.

The existing Tiled map supplies the `Central plaza` zone rectangle (`className: "zone"`, `properties.zone: "plaza"`, `role: "walkable"`, `walkable: true`). Use this map-defined region and current normalized properties; no `WorldMap` contract change or hard-coded coordinates are needed.

## Files

- `src/engine/simulation/summonPosition.ts` — new pure available-position selector.
- `tests/simulation/summonPosition.test.ts` — focused public-interface tests; test-engineer owned.

Do not edit the renderer or app screen; issue 0019 owns integration and can reuse the existing position-command path.

## Dependencies

- `WorldMap` and normalized object properties from `src/contracts/world-map.ts` and `src/engine/world/tiledMapLoader.ts`.
- `NavigationGrid` from `src/engine/pathfinding/navigationGrid.ts`.
- Issue 0019 consumes the selector after issues 0017 and 0018 are implemented.

## Validation

- Verify candidate positions are derived from the named map rectangle rather than constants.
- Verify blocked plaza tiles (including cells intersecting a non-walkable prop) and tiles occupied by another Resident are skipped.
- Verify the chosen candidate is walkable, inside the zone, and deterministic when several candidates are available.
- Verify the target Resident's own position does not make a repeated summon fail or create a second Resident.
- Verify missing/invalid zones and a fully occupied zone return `null`.
- Run the focused test and TypeScript check through the test-engineer phase.

## Limitations

Position selection only prepares a location for relocating one of the existing fictional Residents. It does not implement persistent spawn preferences, family zones, or credential access.

## Verification evidence

- `npm test -- --runInBand tests/features/resident-search/searchResidents.test.ts tests/simulation/summonPosition.test.ts` — 2 suites passed, 12 tests passed.
- `npm run typecheck` — passed.

## Tech-lead review

- No findings. `findCentralPlaza` requires the configured object name, `zone` class, `zone: plaza`, `role: walkable`, and `walkable: true`, then accepts only rectangle geometry. Invalid or missing plaza geometry returns `null`.
- Candidate points are tile centers computed from the `NavigationGrid`; only unblocked cells whose centers fall inside both the half-open plaza rectangle and map bounds are eligible. The selector checks grid dimensions, origin, positive tile sizes, and blocked-array length before enumerating candidates.
- Occupancy is derived from current resident IDs/positions in grid cell coordinates. The target Resident is excluded, so its own cell can be reused; other Residents occupy their cells. Row-major enumeration and replacing the candidate only on a strictly shorter distance produce deterministic nearest-center selection and tie-breaking.
- Complexity is `O(grid cells + residents)` per selection with constant additional state per occupied cell. This is appropriate for the current map-sized grid and existing small fictional resident list.
- Caller assumption: the supplied `NavigationGrid` must have been built from the same `WorldMap`. Shape checks cannot detect a stale grid with matching dimensions but different collision data or geometry. Preserve the existing `createNavigationGrid(map)` pairing when issue 0019 integrates this selector; this is an input invariant, not a defect in the current scoped call path.
- The recorded focused run passed 2 suites / 12 tests across issues 0017 and 0018, and `npm run typecheck` passed. Tests cover normalized-map geometry, collision and non-walkable props, occupied cells, target-cell reuse, deterministic ordering, missing/invalid zones, and full occupancy. Review was source-level; no additional checks were run.
- Canonical status remains `ready-for-human`.
