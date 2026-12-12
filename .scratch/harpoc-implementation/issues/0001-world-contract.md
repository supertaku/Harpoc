# M2 C0 — Freeze shared world contract

Status: ready-for-human

## Expected behavior

Define display-safe types for map pixel bounds, map dimensions/tile size, ordered tile and object layers, semantic tile IDs with flip flags, object geometry/properties, and camera transform/viewport. Map bounds, tile sizes, and object positions/sizes use Tiled map pixels; camera translation and viewport use screen layout pixels; zoom is screen pixels per map pixel. Require bounds to equal `{x:0,y:0,width:columns*tileSize.x,height:rows*tileSize.y}`. A tile object position is its top-left in map pixels. Keep Tiled global GIDs and tileset implementation details out of renderer-facing types. Include no credential or vault fields.

## Files

- `src/contracts/world-map.ts`

## Dependencies

- None. This is the prerequisite for parallel M2-A and M2-B work.

## Validation

- The contracts are consumed by the map loader and pure camera module without editing the shared contract.
- Strict TypeScript check passes after those modules integrate.
