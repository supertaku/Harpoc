# M3-A — World navigation grid and pathfinding

Status: ready-for-human

## Expected behavior

Build a pure navigation grid from the normalized `WorldMap` contract. Use map-pixel/tile coordinates only. Treat cells as traversable by default; mark cells blocked when a rectangle or tile object has `walkable: false` or has the `collision` class. Rasterize object geometry to every intersected tile and clip it to map bounds. Implement deterministic four-neighbor A* with a stable tie-break order. Return a path through tile centers, including the destination; return `null` for invalid or unreachable destinations. A start already at the destination returns a one-point path.

The module must not depend on React Native, the renderer, account metadata, credentials, or vault code.

## Files

- `src/engine/pathfinding/navigationGrid.ts`
- Focused tests are owned by the test-engineer phase under `tests/pathfinding/`.

## Dependencies

- `WorldMap` and normalized Tiled objects in `src/contracts/world-map.ts` and `src/engine/world/tiledMapLoader.ts`.
- No dependency on renderer integration; may be implemented while M2-C finishes.

## Validation

- Test open-grid routes, obstacles and detours, non-walkable collision rectangles/tile objects, bounds, unreachable targets, same-cell paths, and deterministic tie breaking.
- `npm run typecheck` passes.

## Handoff

Implemented `src/engine/pathfinding/navigationGrid.ts` with `createNavigationGrid` and `findPath`. The grid rasterizes collision-class and `walkable: false` rectangle/tile objects across every intersected in-bounds tile. A* uses fixed four-neighbour ordering and stable heap tie-breaking. Returned map-pixel waypoints are tile centers, exclude the current start cell, and include the destination; a same-cell request returns that cell's center as a one-point path. Point objects do not block movement, and object-layer visibility does not change collision semantics.

The module is pure TypeScript and has no renderer, account, credential, or vault dependencies. Its own TypeScript check reported no diagnostics; a concurrent whole-project check reported three unrelated errors in `src/engine/renderer/CommunityMapRenderer.tsx`, which were routed to that file's owner and subsequently corrected. Focused Jest passes: 1 suite, 8 tests. Tech-lead review found no blockers. The reviewed limits are that point objects do not block, all intersected cells of blocking rectangles/tile objects are blocked, and ordinary paths omit the start cell while same-cell paths return one center point.
