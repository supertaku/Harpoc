# M5-C — Retain currently active appearance textures

Status: ready-for-human

## Scope

Fix the renderer's active Appearance image lookup when current Residents collectively select more texture paths than the decoded texture reuse LRU can hold. Keep the existing 16-entry `TextureCache` as a reuse cache for inactive paths. Retain image references separately for paths in the current resolved-appearance catalog and prune those references when that catalog changes.

This is a renderer resource-lifecycle fix for the visual-only, in-memory Appearance feature from issue 0013. It does not change appearance resolution, texture limits, generated assets, the asset manifest, persistence, or native storage.

## Current behavior

- `CommunityMapRenderer` creates one `ResidentAppearanceTextureLoader` per unique active `(packId, texturePath)` in `createResidentAppearanceTextureCatalog()` (`src/engine/renderer/CommunityMapRenderer.tsx:278–305`).
- Each loader puts its decoded image into the module-level `textureCache`, whose capacity is 16 entries (`CommunityMapRenderer.tsx:64–68`), then reports only a revision bump rather than the loaded image (`:163–187`, `:659–665`).
- `addResolvedAppearanceTextures()` obtains custom Appearance images only through `textureCache.get()` (`:307–330`). The LRU can evict a path that remains in the current Appearance catalog. `residentNodes()` then receives a texture with `image: null` and `makeSprite()` omits the selected layer.
- A validated set of selected Appearance layers may contain more than 16 distinct texture paths across Residents, so active visual layers can disappear even though their loader components are still mounted.

## Expected behavior

- Every successfully decoded texture path in the current resolved-appearance catalog remains available to every current Appearance layer that references it, regardless of the LRU's 16-entry capacity.
- Maintain a separate active-image map keyed by the same `(packId, texturePath)` cache key. Loaders report the decoded `SkImage` to the renderer; texture assembly prefers the active-image map and may use the existing LRU for reusable inactive paths.
- Prune active-image references as soon as a path is no longer present in the active catalog. Do not let removed appearance paths accumulate across edits or provider changes.
- Keep one loader per unique active texture path, reuse base textures where already loaded, and keep the 16-entry/64 MiB reuse LRU limits unchanged. Retention should reference the loader's existing decoded image, not trigger duplicate decoding.
- Continue rendering the selected static layer while its active image is available. Keep per-texture decode-limit behavior and leave missing or unsupported texture sources without an image.

## Files and phase ownership

- Developer owns `src/engine/renderer/CommunityMapRenderer.tsx`; it may extract a small pure active-texture state helper under `src/engine/renderer/` if needed for a focused public test seam. Do not change `TextureCache` limits or add appearance state to the app.
- Test-engineer owns `tests/renderer/appearanceTextureRetention.test.ts` (or a similarly focused renderer test path) and the required verification below. Do not couple tests to Skia internals.
- Tech-lead reviews the integrated change; document-writer updates implementation evidence if the milestone status changes.

## Dependencies

- Issue 0013 M5-B Appearance resolution, active manifest selection, and generated development assets.
- Existing static `textureSourceFor`, decode limit, and bounded `TextureCache` contracts.

## Implementation guidance

Keep the LRU as the reuse path for images that are not currently selected. Add a distinct renderer-owned map for currently active appearance images; when a loader completes, publish both its cache key and image. Build the current active-key set from `appearanceTextureSheets`, retain only matching entries, and resolve layer images from active references before consulting the LRU. A small pure helper for publishing/pruning/lookup is preferred if it gives tests a stable seam without widening the renderer's public props.

## Acceptance criteria

1. With more than 16 unique selected Appearance texture paths simultaneously active, every successfully loaded path remains present in the assembled texture map and no selected layer becomes null solely because an earlier active path was LRU-evicted.
2. The regression uses small decoded image tokens and more than 16 distinct paths, preserving the existing LRU capacity; it verifies active references still resolve after the LRU evicts earlier entries.
3. On an Appearance change from one active set to another, an active-image map is pruned to the new set. A removed path is not retained as active, while its image may remain available through the reuse LRU; adding an unrelated new path does not revive a stale active entry.
4. Multiple Residents/layers sharing a path use one active loader and one active image entry. Switching packs uses pack-scoped keys so one provider's image is never used for another provider's path.
5. Base textures continue to take precedence when already loaded; empty appearance resolutions and assets with no registered texture source remain safe.
6. `ResidentRenderData` stays visual-only. No account IDs, family IDs, credentials, vault state, or persistence fields enter renderer state, logs, navigation, or cache keys.
7. The LRU entry/byte limits and per-texture decode limit remain unchanged; no loader is created per Resident or per semantic animation frame.

## Validation

- Add a pure public-interface regression with at least 17 unique active texture paths and deterministic image tokens. Demonstrate that earlier active paths remain resolvable after the 16-entry reuse LRU evicts them and that no assembled selected layer has a null image.
- Add a public-behavior regression that changes the active catalog and proves stale active entries are pruned, with a separate assertion that reuse through the LRU remains possible.
- Cover shared paths, pack-scoped keys, empty catalog, and base-texture reuse in the focused suite.
- Run the focused renderer suite, `npm run typecheck`, the full Jest suite for the integrated M3–M5 visual slice, asset validation if the implementation touches asset wiring, and Android Hermes export.
- Native decoded-memory pressure and visual behavior remain unverified without a development build/device. The active map must not be described as a device memory benchmark.

## Security and domain constraints

- Use only resolved visual `Appearance` asset definitions and registered texture sources.
- Keep credentials and all vault/account/family state outside renderer code and texture cache keys.
- Use fictional in-memory Residents only; do not add persistence.
- Premium LimeZu assets remain outside the repository and deferred until supplied by the user.

## Handoff

Complete one bounded renderer implementation, then hand it to the test-engineer. The core regression must reproduce the >16 active-path eviction without requiring a native Skia surface. After focused and integrated verification, tech-lead reviews the result before documentation updates. Keep native rendering, accessibility, and memory benchmarks explicitly pending.

## Tech-lead review

- No blocking findings. The renderer publishes each loaded image to the bounded reuse LRU and, while its `(packId, texturePath)` key is active, to the separate active-image map. `addResolvedAppearanceTextures()` prefers a loaded base path, then the active map, then the reuse LRU, and still rejects per-texture estimates above `MAX_TEXTURE_DECODED_RGBA_BYTES`.
- Active sheet catalog keys are deduplicated by pack and texture path. The rendered lookup derives an immediately filtered view for the current key set; an effect prunes inactive entries from stored state. Pack changes use different keys, and late loader callbacks are ignored unless the path is still active. The 16-entry and 64 MiB `TextureCache` limits are unchanged; active retention references the same `SkImage` returned by the loader rather than decoding another copy.
- `appearanceTextureRetention.test.ts` covers more than 16 active paths, an evicted LRU entry, pruning after catalog change while retaining reuse-cache lookup, shared-path deduplication, pack scoping, empty catalogs, and missing images. The focused test and typecheck phase were reported green; this review did not run checks.
- Review used issue-owned source because the workspace has no `.git` repository. Native decoded-memory pressure and visual behavior remain unverified. No production or test files were changed by this review.
