# M4-A — Directional animation playback and placeholder catalog

Status: ready-for-human

## Expected behavior

Turn the existing manifest animation metadata into a deterministic playback module driven by elapsed simulation time. Select idle or walking animation by movement state and direction, honor frame duration and looping, and return a safe idle fallback when an animation or direction is absent. Expand the generated placeholder catalog to include original directional idle and walking frames so movement can be observed without premium artwork. Keep frame selection independent of wall clocks and UI rendering.

Preserve existing one-frame idle definitions and provider validation. If a manifest shape change is necessary to keep all currently composited layers synchronized, make the smallest compatible change, validate it, and document the version behavior in the issue handoff before renderer integration.

## Files

- `src/engine/animation/playback.ts`
- `src/assets/types.ts` and `src/assets/validation/manifest.ts` only if the current manifest contract needs a narrow extension.
- `scripts/assets/generate-placeholders.cjs`
- `assets/manifests/placeholder.json` and `assets/manifests/alternate.json`
- `src/assets/textureSources.ts` and generated original placeholder textures.
- Focused tests are owned by the test-engineer phase under `tests/animation/`.

## Dependencies

- M1 manifest/provider contract.
- M3 simulation state and direction names; playback logic may be implemented in parallel if its public inputs remain state/direction/elapsed time.

## Validation

- Verify frame selection across durations, loop boundaries, non-looping completion, all directions, one-frame animation, and missing-animation fallback.
- Validate both manifests after placeholder generation and retain both provider packs.
- `npm run typecheck` and Android Hermes export pass.

## Handoff

Implemented deterministic `selectAnimationFrame` in `src/engine/animation/playback.ts`. `AnimationDefinition.duration` is milliseconds per frame. IDs use `animation.<state>.<direction>`; missing walk/direction definitions fall back to directional idle and then the first idle. The result includes one shared `frameIndex` plus body/default and optional per-layer semantic frame IDs. Non-looping animations hold their last frame and report `completed` after the sequence duration.

Added optional, backward-compatible `layerFrames` arrays to manifests. Each provided layer sequence must match the body/default frame count and reference a character asset that declares that compositing layer. `schemaVersion` remains 1; both generated pack versions are now 1.1.0. Older one-frame animations without `layerFrames` remain valid and return frame 0.

The placeholder generator now creates original four-direction idle and walking sheets for body, top, pants, and footwear in both packs. Hair stays a static appearance layer so a chosen hairstyle remains visible. Static Metro mappings route animation frame IDs to their layer sheet. The renderer integration is intentionally left to M4-B.

Verification: focused playback plus manifest Jest passed (2 suites, 42 tests); texture-source mapping Jest passed (1 suite, 1 test); `npm run typecheck` passed; Android Hermes export passed with 1,929 modules and 54 assets, producing a 4.5 MB bundle. The export confirms the animation sheets are included in Metro output. Native animation smoothness and cache pressure remain unverified pending a development build/device.

Test-engineer scenarios: select exact idle/walk direction; verify frame 0 and exact duration boundaries; verify looping wraps and non-looping playback holds the last frame and marks completion; preserve a one-frame loop; fall back from missing walking/direction definitions to matching or first idle; return no frame when no idle exists; keep every `layerFrames` asset aligned to the selected body `frameIndex`; handle negative/non-finite elapsed time safely; validate both updated manifests; verify every animation sheet asset ID resolves to the correct static Metro texture mapping and manifest frame rectangle.

Tech-lead review confirmed per-frame millisecond timing, fallback ordering, layer-frame validation, and M4-B seam. It found the built-in legacy idle and extreme finite-duration cases described below.

## Review remediation

- Preserved the canonical built-in one-frame `animation.idle.south` in both packs (`character.body.standard`, duration 1000 ms, looping, and no `layerFrames`). The new idle catalog covers north/east/west; the walking catalog covers all four directions.
- Playback now handles an overflowing finite elapsed/duration quotient deterministically: looping playback selects frame zero; one-shot playback selects the last frame and marks completion. The selected index stays in range, and missing/empty frame assets return no selection rather than an undefined asset ID.
- The placeholder generator ran successfully. Manifest inspection confirmed exactly one legacy entry per pack with the expected fields and no `layerFrames`; the remaining directional catalog is retained. `npm run typecheck` passed. Post-fix focused Jest passed: 3 suites, 45 tests. A fresh Android Hermes export passed with 1,929 modules and 54 assets, producing a 4.5 MB bundle at `.tmp/android-export-m4a-reviewfix/_expo/static/js/android/entry-4f6e21741b34689c4d6f9296352fc2d8.hbc`. Tech-lead re-review is pending.
- Documentation phase must update `docs/ASSET_MANIFEST_SPEC.md` for per-frame millisecond `duration` and optional validated `layerFrames`, and correct the stale animation statements in `docs/IMPLEMENTATION_STATUS.md`.
