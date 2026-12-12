# M2-A — Tiled JSON loader and placeholder map

Status: ready-for-human

## Expected behavior

Normalize finite orthogonal Tiled JSON with numeric row-major tile layers, multiple tilesets/global `firstgid` lookup, empty GIDs, horizontal/vertical/diagonal transform flags, and ordered object layers containing point, rectangle, or tile objects with typed custom properties. All normalized map geometry and tile sizes use Tiled map pixels; tile-object x/y are top-left coordinates. Bounds must be `{x:0,y:0,width:columns*tileWidth,height:rows*tileHeight}`. Each tile maps to one semantic asset ID; the active manifest definition supplies its frame. Add an original placeholder community map using semantic asset IDs. Reject unsupported orientation, chunked/infinite data, compressed/base64 layers, external TSX, malformed dimensions, and unmapped GIDs with explicit errors.

## Files

- `src/engine/world/tiledMapLoader.ts`
- `assets/maps/community.json`
- `tests/world/tiledMapLoader.test.ts`

## Dependencies

- M2-C0 shared types in `src/contracts/world-map.ts`.
- Runs in parallel with M2-B camera geometry; do not edit contract, camera, renderer, or app files.

## Validation

- Focused Jest coverage for multiple tilesets, GID flags, empty cells, object properties/order, and invalid/unsupported inputs.
- `npm run typecheck` passes.

## Handoff

Implemented `loadTiledMap` and the original `community-placeholder` fixture. The loader preserves semantic asset IDs, resolves multiple `firstgid` ranges, flip flags and ordered layer/object properties, normalizes tile-object positions to top-left coordinates, and rejects unsupported Tiled input with path-specific errors. Focused Jest coverage passes: 1 suite, 12 tests. `npm run typecheck` passed when run for the loader tests. Tech-lead review found no blocking defect. The documentation phase still needs a concise supported/unsupported Tiled feature inventory as required by Master Plan §9.1.
