# M2-D — Load textures referenced by the active map

Status: ready-for-human

## Scope

Make the renderer load every unique semantic asset referenced by the supplied `WorldMap`, in addition to the fixed assets needed for resident fallback composition. Resolve map asset IDs through the active `AssetRegistry` and use its provider/category/default fallback when a referenced ID is unresolved. Keep map draw-plan lookup keyed by each original requested map ID so a fallback definition can still render at the correct tile/object.

This work is limited to map-referenced tile and tile-object textures. It does not load every asset in a manifest, add new asset art, change map contracts, or modify the app screen.

## Current behavior

- `useTextures()` in `src/engine/renderer/CommunityMapRenderer.tsx:252–275` calls image hooks for a fixed list of ten `ASSET_IDS` only.
- `tileAtlases()` and `objectNode()` look up textures using the map's original `cell.assetId` or `object.geometry.assetId` (`CommunityMapRenderer.tsx:364–365`, `:596–607`). A valid Tiled asset outside the fixed list therefore has no texture-map entry and is skipped.
- `useAssetTexture()` asks the registry to resolve a requested ID, but the resulting texture map is keyed only by `definition.id` (`:117–137`, `:264–275`). If an unresolved map ID resolves through the provider fallback, the fallback definition is stored under its own ID, so the original map ID still misses the lookup and the fallback is not drawn.

## Expected behavior

- Derive unique requested asset IDs from all non-null cells in every `WorldTileLayer` and from every `WorldObjectGeometry` of kind `tile` in object layers. Ignore empty cells and non-tile object geometry.
- Resolve each map request against the currently selected provider. Load its resolved definition through the provider-specific static `textureSourceFor` mapping. Where a valid category/default fallback is returned, associate the loaded fallback definition/image with the original request ID so `tileAtlases()` and `objectNode()` can keep their current request-ID lookup.
- Deduplicate repeated map IDs and decoded sheets by pack and resolved `texturePath`; multiple request IDs that resolve to one fallback path share a loader/image while retaining aliases for every requested ID.
- Retain decoded images separately for every unique map texture path in the current map, keyed by `(packId, resolved texturePath)`, until that path is no longer referenced. Map-derived sheets are active for the renderer's lifetime, so the 16-entry reuse LRU must not be the only source of their images. Prune retained map images when the map or provider changes. Reuse the active-image helper from issue 0020 if its interface still fits, or use a similarly small generic helper.
- Reuse already-loaded base textures, including the fixed `ASSET_IDS`, and preserve the existing bounded decoded-image cache, decode limit, and one-loader-per-unique-texture-path behavior. Do not load unrelated definitions from the active manifest.
- Keep image-hook calls React-safe: use one child loader per unique texture path (or an equivalent hook-safe pattern), never a `useImage` call inside a variable-length loop and never a loader per map cell.
- If a request cannot resolve to a definition or a registered static source, skip it safely without crashing or substituting unrelated data.

## Files and phase ownership

- Developer owns `src/engine/renderer/CommunityMapRenderer.tsx`. A small pure helper such as `src/engine/renderer/mapTextureCatalog.ts` may be added to derive map requests, resolve aliases, and deduplicate texture paths for testability. Reuse `src/engine/renderer/activeTextureImages.ts` for active-image retention/pruning shared by Appearance and map textures; avoid parallel active-image implementations.
- `src/assets/registry.ts` may be read-only dependency; do not broaden its fallback policy unless the existing provider contract demonstrably cannot support this behavior.
- `src/assets/textureSources.ts` should change only if a real checked-in map fixture asset needs a static Metro mapping; do not create unrelated asset catalog entries to test the selector.
- Test-engineer owns focused coverage under `tests/renderer/` (for example, `tests/renderer/mapTextureCatalog.test.ts`). Avoid tests coupled to Skia internals or one image-hook instance per map cell.
- Do not edit `app/index.tsx`; the renderer receives the normalized `WorldMap` already.

## Dependencies and ordering

- Existing M1 active provider, manifest validation, category/default fallback, and static Metro texture source contracts.
- Existing M2 map loader and renderer composition (`0002`, `0004`, `0014`, `0015`).
- Issue 0020 must finish implementation, focused tests, and review first because both issues modify `CommunityMapRenderer.tsx`.

## Validation

- Add a normalized map fixture with a valid mapped semantic asset outside the hard-coded `ASSET_IDS`; verify it is requested from the active provider and available under its original map ID for tile rendering. Cover a tile object geometry as well as a tile-layer cell.
- Add an unresolved semantic ID whose category fallback exists; verify the fallback's provider-specific texture source and definition are aliased under the original request ID and render safely. Cover an unresolvable/no-source result as a safe skip if the provider test double permits it.
- Verify repeated IDs and different request IDs that resolve to a shared texture path create one loader request per `(packId, texturePath)` and preserve every request-ID alias.
- Add a regression with at least 17 distinct active map texture paths and the existing 16-entry reuse LRU. After early entries have been evicted from the LRU, every successfully loaded map path must still resolve to its active image under each original request ID.
- Change the map or provider in a helper-level test and verify image references for paths no longer active are pruned, while still-active paths retain their images. Keep the LRU at 16 entries and verify duplicate map requests sharing a path use one loader/image.
- Verify empty/null cells and point/rectangle objects do not create texture requests, and base-texture paths are reused.
- Run the focused map texture tests, relevant renderer/draw-plan and registry suites, `npm run typecheck`, the full relevant suite, asset validation, and Android Hermes export. Native Skia rendering and map performance remain unverified without a development build/device.

## Security and asset constraints

- Map textures resolve only through the selected provider and statically registered Metro sources; do not add arbitrary runtime file paths or network fetching.
- Keep vault code, account/credential/family data, and persistence handles out of renderer props, image keys, and logs.
- Use no purchased LimeZu files unless the user supplies them with license details.

## Handoff

The developer owns the renderer texture catalog/loader implementation and does not run tests. The test-engineer owns public-interface tests for valid custom requests, registry fallback aliasing, deduplication, and safe unresolved requests. Re-review the M2 renderer after issue 0020 is integrated; keep tests focused on pure request/source mapping and rendered-map lookup rather than Skia internals.

## Tech-lead review

**Outcome: clear; ready for human review.**

- `mapTextureCatalog.ts` derives unique requests from non-null tile cells and tile-object geometry, ignores other geometry, and resolves requests through the active registry. Resolved category/default fallbacks retain aliases under the original map IDs; missing definitions or static sources are skipped.
- Unique decoded sheets are keyed by pack and resolved texture path. Renderer wiring loads one child per unique sheet, retains currently referenced images through `activeTextureImages.ts` outside the bounded reuse LRU, and prunes inactive paths when the map/provider changes. Base texture images are preferred when available, and map-loaded images are shared with appearance texture composition.
- `mapTextureCatalog.test.ts` covers custom mapped IDs in tile and tile-object geometry, fallback aliases, no-source skips, base-image reuse, deduplication, more than 16 active paths, and pruning across map/pack changes. `appearanceTextureRetention.test.ts` imports the renamed `activeTextureImages.ts` helper and covers the shared retention behavior.
- Test phase reported both renderer suites passing (2 suites, 11 tests) and typecheck green. This review did not rerun checks.
- No production correctness finding remains. Native Skia rendering and device behavior remain unverified, as stated in the validation scope.
