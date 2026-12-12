# M2-B — Pure camera geometry

Status: ready-for-human

## Expected behavior

Implement pure map/screen coordinate conversion, focal-point-preserving zoom, zoom and bounds clamping, and camera centering. Map bounds use Tiled map pixels; viewport/translation use screen layout pixels; zoom is screen pixels per map pixel. Use the shared convention `screen = mapPixel * zoom + translation`. When the world is smaller than the viewport on an axis, center it rather than exposing blank space. Avoid React Native or Reanimated dependencies.

## Files

- `src/engine/camera/geometry.ts`
- `tests/camera/geometry.test.ts`

## Dependencies

- M2-C0 shared types in `src/contracts/world-map.ts`.
- Runs in parallel with M2-A map loading; do not edit contract, world loader, renderer, or app files.

## Validation

- Focused tests for round-trip conversions, zoom focal stability, all four edges, small-world centering, zoom limits, and nonzero world origins.
- `npm run typecheck` passes.

## Handoff

Implemented pure world/screen transforms, focal-point-preserving zoom, zoom clamping, bounds clamping, and centering. The focused camera suite passes 11 tests, and strict TypeScript checking passed. Tech-lead review found no blocking defect. The M2-C integration must establish and verify the initial 4× map-pixel scale against a stated phone viewport; native gesture behavior remains unverified.
