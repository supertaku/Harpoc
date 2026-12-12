# M4-B — Render resident animations

Status: ready-for-human

## Expected behavior

Connect M4-A playback to M3 simulation state and the currently selected provider's manifest.

- Add a narrow read-only `AssetRegistry.getAnimationDefinitions()` accessor for the active manifest's `animations` (empty when the selected pack declares none). It follows the registry's existing selected-provider precondition; do not import either built-in manifest into the renderer.
- For each visible simulated resident, derive `idle`/`walk` from `behavior.kind` and direction from its simulation snapshot. Use `selectAnimationFrame` with accumulated active simulation time. Resolve its selected body and `layerFrames` semantic IDs through the active registry to the corresponding `AssetDefinition.frame`, `layerOrder`, `layerOffset`, and `texturePath`. Preserve existing static layers when the catalog has no synchronized frame for that layer.
- Keep animation locomotion details internal to the renderer. Do not expand `ResidentRenderData` or the app's position callback; the callback remains `{ id, position }` only. Do not introduce account, family, credential, appearance-save, or vault data into simulation state.
- Advance the animation clock by the same capped simulation delta consumed by M3-B (`MAX_SIMULATION_DELTA_MS`), not by `Date.now()` or the absolute RAF timestamp. The existing `simulationActive` lifecycle gate pauses it in the background; restarting the RAF loop uses a fresh previous-frame timestamp without a catch-up jump.
- Publish any renderer-facing locomotion snapshot and animation time only at the existing 30 Hz-or-slower publication point. Do not add per-RAF React state updates.
- Resolve/select frames and create animated draw nodes only for residents that survive the visible scene draw plan. Simulation may continue for off-screen residents, but off-screen residents must not perform per-frame animation selection, asset resolution, or rendering work.
- Group every body/layer frame definition by `(packId, texturePath)`. Provide exactly one image loader/hook and one decoded `TextureCache` entry per unique sheet path, using a representative semantic frame ID with the existing `textureSourceFor` mapping. Cache identity must be pack plus path, not semantic frame ID. Reuse a path already loaded by the base texture hooks; do not start a second loader for it. Continue resolving each selected frame ID to its own source rectangle and layer metadata while sharing the sheet image.
- Keep loader/hook count bounded by unique sheets, never by semantic frame count or resident count. The legacy south idle references the already-loaded static body sheet; the four other unique animation sheets in each built-in pack need one additional loader each. Reuse the same sheet image across residents and frames; do not add a component or image hook per animation frame. Keep the existing per-visible-resident composited Skia node count stable as frames change.
- Walking residents animate in their current direction; idle residents use a directional idle frame. Preserve M4-A directional fallback behavior. If there is no usable frame set or frame definition, render the existing safe static asset fallback.

## Files

- `src/engine/renderer/CommunityMapRenderer.tsx`
- `src/assets/registry.ts` — expose the selected manifest's animation definitions through the narrow read-only accessor.
- `src/engine/animation/residentAnimationFrames.ts` — pure, testable `resolveResidentAnimationFrames` seam from locomotion state, direction, simulation time, animation definitions, and asset-definition lookup to body/layer frame definitions; `createAnimationTextureSheetCatalog` groups frame definitions by pack/path and excludes paths already loaded by base textures.
- `tests/animation/residentAnimationFrames.test.ts` — test-engineer owned focused public-interface coverage.
- `tests/assets/registry.test.ts` — extend existing registry coverage for provider-specific animation definitions and the no-selection precondition.
- No manifest, generator, simulation-core, or camera edits. Keep the public `ResidentRenderData` contract and app position callback unchanged.

## Dependencies

- M3-C simulation integration.
- M4-A playback module and placeholder catalog.

## Validation

- Test-engineer verifies the pure animation-to-layer resolver for idle/walk state, all four directions, M4-A fallback behavior, synchronized body/layer frames, missing frame fallback, and preservation of static layers without `layerFrames`.
- Verify the sheet catalog deduplicates all body/default and `layerFrames` references by `texturePath`; for the built-in packs, the legacy body sheet is reused and exactly four additional animation sheet loaders are created. Verify cache keys include pack and path so frame IDs sharing a sheet reuse one decoded image.
- Source review confirms image loader/hook count is proportional to unique sheet paths, never frame IDs/residents; frame selection/rendering occurs only after resident culling; and resident animation snapshots/time do not add React updates beyond the existing 30 Hz cap.
- `npm run typecheck` and Android Hermes export pass.
- Native animation smoothness, actual decoded-memory pressure, and off-screen draw performance remain unverified without a device.

## Handoff

Developer owns the listed registry/resolver/renderer files and does not run tests. Test-engineer owns the listed focused test files. Tech-lead reviews this integration before adding resident gesture interactions. Keep implementation localized: reuse the existing registry, M4-A selector, source mapping, and bounded LRU rather than adding a second animation catalog or texture cache.

## Implementation handoff

- `AssetRegistry.getAnimationDefinitions()` returns the selected provider's read-only animation catalog and follows the existing selected-provider precondition.
- Added `resolveResidentAnimationFrames()` for the visible-resident seam. It selects directional idle/walk frames through M4-A playback, returns the resolved body definition plus valid synchronized layer definitions, and returns `undefined` when no usable body frame exists so the renderer keeps its static fallback layers.
- Added `createAnimationTextureSheetCatalog()` to collect body and layer frame definitions by `(packId, texturePath)`, using one representative semantic frame ID per new sheet. Existing base texture paths are excluded from the loader list and resolved from the base texture map; the four additional animation sheets per built-in pack each use one `AnimationTextureSheetLoader` and one path-keyed LRU cache entry.
- Animation locomotion snapshots remain renderer-internal. They publish at the existing 30 Hz cadence; the app callback remains `{ id, position }`. Animation time increments by the same 100 ms-capped elapsed delta passed to `simulateResidents`; the existing AppState gate pauses it without catch-up. Frame resolution runs only in `residentNodes` created from the visible draw plan.
- Body and synchronized layer definitions retain their source frame, layer order, offset, and texture path while sharing decoded sheet images. Static layers remain in the composition when there is no synchronized frame or its sheet is not available. `ResidentRenderData` and the app callback contract were not changed.
- Developer did not edit tests, run Jest, typecheck, or export. Test-engineer should add focused resolver/catalog and registry accessor coverage, then run typecheck and Android Hermes export. Native animation smoothness, decoded-memory pressure, and off-screen rendering performance remain unverified without a device.

## Test-engineer verification

- Added `tests/animation/residentAnimationFrames.test.ts` for both idle and walk resolution in all four directions; directional idle and first-idle fallback; synchronized body/layer frame selection and metadata; absent/invalid body and layer fallbacks; the legacy idle case without `layerFrames`; sheet-path deduplication; static texture-path exclusion; and pack-scoped cache keys.
- Extended `tests/assets/registry.test.ts` to verify the selected provider's animation catalog, an empty result when the selected manifest has no catalog, and the existing no-selection precondition.
- `npm test -- --runInBand --runTestsByPath tests/animation/residentAnimationFrames.test.ts tests/assets/registry.test.ts tests/animation/playback.test.ts`: **3 suites, 28 tests passed**. The implementation preceded this test-engineer handoff, so no pre-implementation red run was available.
- `npm run typecheck`: passed.
- `npx expo export --platform android --output-dir .tmp/android-export-m4b`: passed after redirecting Expo state and temporary paths into workspace `.tmp`; **1,938 modules**, **54 assets**, and a **4.5 MB** Hermes bundle at `.tmp/android-export-m4b/_expo/static/js/android/entry-1fb0d664187daa0cd9c614856d4be242.hbc`. This is a JavaScript bundle, not a native APK.
- Source review confirms `animationSheets` creates one `AnimationTextureSheetLoader` per unique `(packId, texturePath)` catalog entry, each loader uses one `useImage`, and decoded cache keys use pack plus texture path. Existing base-sheet images are available by texture path and paths already in the static texture set are excluded from the loader catalog. Animation resolution occurs inside `residentNodes` invoked from the culled dynamic draw plan. The RAF loop passes the same 100 ms-capped delta to simulation and animation elapsed time, React snapshots publish no faster than 30 Hz, and the app-facing callback remains `{ id, position }`.
- The initial source review found that synchronized clothing layers could animate while the body sheet was still loading. The targeted regression below led to an M4 developer remediation that gates the complete animation composition on all selected sheets.
- Native animation smoothness, actual decoded-memory pressure, and off-screen draw performance remain unverified without a device. The issue's canonical `Status:` remains `ready-for-human`; the test-engineer phase is complete and the review handoff is **ready-for-review**.

## Targeted regression — synchronized sheet readiness

- Added tests for the proposed public `areResidentAnimationSheetsLoaded(resolvedAnimation, isTexturePathLoaded)` seam: body-only readiness, a body plus top/pants that remains unready while any selected sheet is absent, and readiness once all selected sheets are present while an omitted static `front-hair` layer is not required.
- Red phase: `npm test -- --runInBand --runTestsByPath tests/animation/residentAnimationFrames.test.ts` failed the two new readiness cases because `areResidentAnimationSheetsLoaded` is not yet exported. The other 13 tests in that suite passed.
- M4-B remediation: exported the pure `areResidentAnimationSheetsLoaded()` helper. It requires the selected body texture path and each resolved synchronized layer texture path; it does not require omitted static layers.
- Renderer remediation: `residentNodes` now opts into the animated body and synchronized layers only when every required path resolves to a loaded base or animation sheet image. If any sheet is unavailable, fails to load, or exceeds the decode limit, it uses the complete static body/layer definitions and their base images for that render.
- Loader count, cache keys, and resident/app contracts are unchanged. The readiness regression is green: `npm test -- --runInBand --runTestsByPath tests/animation/residentAnimationFrames.test.ts -t 'considers a body-only animation|waits for the body and every selected synchronized layer sheet'` passed **2 tests** (13 unrelated tests skipped). This verifies body-only readiness, each missing body/top/pants path blocks the pose, and all selected paths permit it even though the body declares an omitted static `front-hair` layer.
- Final focused verification: `npm test -- --runInBand --runTestsByPath tests/animation/residentAnimationFrames.test.ts tests/animation/playback.test.ts tests/assets/registry.test.ts tests/assets/manifest.test.ts tests/assets/textureSources.test.ts` passed **5 suites, 66 tests**. `npm run typecheck` passed.
- Android Hermes export passed with **1,938 modules**, **54 assets**, and a **4.5 MB** bundle at `.tmp/android-export-m4b-remediation/_expo/static/js/android/entry-d9d2c60433a2824f8a9ddf5dfe0775f3.hbc`. Expo state and temporary paths were redirected into workspace `.tmp`. This is a JavaScript bundle, not a native APK.
- Source review confirms body-only playback needs the body's image; synchronized playback needs the body and every resolved selected layer image. Omitted static layers are not in `layerDefinitions` and do not block readiness. Any missing selected image leaves the full static composition in place. Native asynchronous loading behavior and animation smoothness were not exercised on a device.
- The original red phase remains documented above. Remediation checks are complete and the issue is **ready-for-review**; its canonical `Status:` remains `ready-for-human`.

## Tech-lead re-review

- **Resolved:** The prior Medium finding is fixed. `areResidentAnimationSheetsLoaded()` requires the selected body sheet and every resolved synchronized `layerFrames` sheet before `residentNodes` uses any animated definition. If any required image is missing or unavailable, the renderer keeps the complete static character composition for that draw. Independent loader completion can no longer create an animated-body/static-clothing pose.
- **Body-only and omitted static layers:** A body-only animation checks only its body sheet. Layers not listed in that animation's `layerFrames` remain static and do not block readiness. The focused test covers the legacy south idle and an omitted static `front-hair` layer.
- **Layered readiness:** When top/pants or other synchronized layers are present, each resolved frame definition contributes its `texturePath`; any missing selected path keeps all layers static until the full pose is ready. The regression verifies missing body/top/pants paths individually and readiness once all are available.
- Registry/provider selection, cache identity by `(packId, texturePath)`, culling, simulation-time selection, 30 Hz publication, and the unchanged renderer/app data contracts remain as reviewed. The 5-suite/66-test run, typecheck, and Hermes export above are recorded after the readiness remediation.
- No additional findings. Native animation smoothness, asynchronous image-load timing, cache pressure, and off-screen rendering performance still require device validation. I made no code changes and ran no checks during this review.

Final disposition: **ready-for-human**.
