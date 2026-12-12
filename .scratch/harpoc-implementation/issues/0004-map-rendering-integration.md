# M2-C — Map renderer and app integration

Status: ready-for-human

## Expected behavior

Load and render the Tiled placeholder map through semantic assets, batch visible tiles through Skia, draw object layers and display-safe residents with depth ordering, wire pan/pinch through camera geometry with bounds clamping and focal-point preservation, and cull off-screen content. Keep the community map larger than the viewport and do not use an oversized ScrollView.

## Files

- `app/index.tsx`
- `src/engine/renderer/CommunityMapRenderer.tsx`
- A focused pure culling helper/test only if needed.

## Dependencies

- M2-A Tiled loader and fixture.
- M2-B camera geometry.

## Validation

- Focused tests for extracted culling/placement logic if applicable.
- `npm run typecheck` and Android Hermes export pass.
- Native runtime performance and gestures remain unverified without a build/device.

## Implementation handoff

- `app/index.tsx` loads `assets/maps/community.json` through `loadTiledMap`, centers on its spawn point, and drives pan/pinch with bounded zoom and world-edge clamping. Pinch preserves its focal map point unless an edge clamp must take precedence.
- The initial zoom is 4 screen-layout pixels per map pixel. The 320×640 fixture therefore draws at 1280×2560 screen-layout pixels (about 3.2 phone viewports wide and 3 phone viewports high for a 400×850 viewport).
- `src/engine/renderer/CommunityMapRenderer.tsx` batches visible cells by semantic texture in Skia Atlas, applies Tiled H/V/diagonal tile transforms, renders visible tile objects and fictional display-safe residents in y-depth order, and keeps foreground-layer objects above residents. Camera updates stay on the UI thread; the renderer refreshes its culling window at most about 13 times per second with a one-viewport prefetch margin.
- Verification by implementation: `npm run typecheck` passes. The test-engineer owns focused loader/camera tests; Android Hermes export and native runtime checks are pending integration verification.
- Scope notes for documentation: the loader accepts finite orthogonal JSON with embedded tilesets, numeric row-major GIDs, tile/object layers, H/V/diagonal GID flags, point/rectangle/tile objects, zero-offset layers, and string/int/float/bool properties. It rejects infinite/chunked maps, CSV/base64/compression, external TSX/templates, nonzero layer offsets, rotated objects, ellipse/polygon/polyline/text geometry, and non-primitive property types. The renderer draws tile layers and tile objects; zone, spawn, entrance, and collision objects remain semantic data for later simulation and are not drawn.
- Native gesture responsiveness and frame-time performance have not been measured because a development build/device is unavailable.
