# M2-C1 — Complete map renderer composition

Status: ready-for-human

## Expected behavior

Complete the §9.3 renderer behavior in the current Skia map renderer. Define a small `ResidentRenderData` contract containing only fields the renderer uses: stable resident ID, appearance ID, world position, a ready-to-display fictional badge label, and an optional display-only interaction effect. The renderer must not accept `ResidentDisplayData` or receive account IDs, family IDs, credentials, vault state, or other service-layer data.

Keep visible map content in a deterministic draw plan. Preserve Tiled source order for static tile-layer batches; exclude hidden layers and keep culling. Combine ordinary world-object and resident commands in a world-space base-Y depth sort, using source layer/object order and a stable ID as tie-breaks. Promote foreground layers above that stack for both tile and object layers; within the foreground stack keep tile-layer source order and sort foreground objects by their base Y with stable Tiled-order tie-breaks. Until the map contract has an explicit foreground marker, the supported convention is a case-insensitive `foreground` substring in the layer name. Add interleaved tile/object fixtures so this behavior stays explicit.

Render a floating badge for each visible resident and one simple display-only interaction treatment for the focused/demo resident (for example, a halo). Keep nearest-neighbor sampling for pixel-art textures. Batch flipped tile cells by texture and transform so the React/Skia node count is bounded by visible layer/texture/transform groups, not by the number of flipped cells; preserve all eight H/V/diagonal combinations. Do not create a component per tile or per resident animation frame.

## Files

- `src/contracts/resident-rendering.ts` — new minimal renderer input type.
- `src/engine/renderer/CommunityMapRenderer.tsx` — render badges/effect, use the safe input type, and draw the ordered scene.
- `src/engine/renderer/drawPlan.ts` — new pure helper for ordered/depth-sorted visible draw batches.
- `src/engine/renderer/residentDecorationLayout.ts` — pure geometry helper for badge and focused-halo placement relative to the placed body rectangle.
- `tests/renderer/drawPlan.test.ts` — test-engineer owned; new focused draw-plan and transform batching tests.

Do not edit `app/index.tsx`; issue 0015 owns that file and adapts app data to this contract.

## Dependencies

- 0002 Tiled map loader and `WorldMap` contract.
- 0003 camera geometry for viewport culling.
- No dependency on M3 simulation; use only fictional preview residents and labels.
- 0015 app projection and focus control depends on this renderer contract.
- Keep 0009 animation renderer work and 0011 resident gesture integration behind this issue to avoid simultaneous edits to the renderer file.

## Validation

Test-engineer scenarios:

- Interleaved visible tile/object layers retain the specified static/foreground ordering; hidden layers never enter the plan.
- Ordinary object/resident commands sort by base Y; equal-depth ties are stable by Tiled order and stable ID.
- Foreground tile layers draw after the dynamic stack; foreground object depth order is correct.
- Every H/V/diagonal flag combination maps each tile corner to the expected destination, including combined flags.
- Many flipped cells sharing a layer, texture, and transform produce a bounded batch/node count rather than one React subtree per cell.
- Badge and focused-effect commands are present for visible residents and omitted when culled.
- A non-default body anchor keeps the badge and focused halo attached to the placed body rectangle through `residentDecorationLayout`.
- `npm run typecheck` and Android Hermes export pass; inspect the preview if a runtime is available.

Native draw performance and visual fidelity remain unmeasured until an Android/iOS development build and device are available. Do not report a benchmark without that evidence.

## References

- Master Implementation Plan §§9.3–9.4.
- React Native Skia v2 [Atlas documentation](https://wcandillon.github.io/react-native-skia/v2/docs/shapes/atlas/) describes Atlas as a batched path for multiple instances of an image with per-sprite transforms.

## Implementation handoff

- `ResidentRenderData` is defined in `src/contracts/resident-rendering.ts` with only `id`, `appearanceId`, `position`, `badgeLabel`, and optional `interactionEffect: 'focused'`.
- `createSceneDrawPlan(layers, residents, bounds?)` in `src/engine/renderer/drawPlan.ts` filters hidden/out-of-view content, preserves tile-layer order, and returns the ordinary and foreground draw stacks.
- `groupTransformedTileSprites(sprites)` groups flipped cells by texture ID and all three transform flags; `tileTextureCorners(transform)` exposes destination-corner UV order for the eight flip combinations.
- The renderer uses one indexed Skia `Vertices` mesh per visible layer/texture/transform group for flipped cells. It uses an image shader with nearest sampling and source-frame inset UVs. Atlas remains in use for ordinary tile batches.
- Residents receive floating display labels and an optional focused halo. Renderer props no longer accept `ResidentDisplayData`.
- The label and focused halo are positioned from `placeAsset(body, anchor, 1)`, so custom manifest body anchors keep both treatments attached to the visible body rectangle. The shadow remains anchored at the resident's world position.
- `residentDecorationLayout(bodyRect, textMetrics, focused)` in `src/engine/renderer/residentDecorationLayout.ts` is the pure placement seam used by the renderer. It returns badge rectangle/text baseline and optional halo center/radius; the world-anchor shadow remains outside the helper.
- `npm run typecheck` reports only the expected `app/index.tsx` adapter error: it still passes `ResidentDisplayData` and is owned by issue 0015. No tests or Hermes export were run in this developer task. Tester should add the focused draw-plan, transform, and batching scenarios; rerun typecheck and Android Hermes export after issue 0015 adapts the app input.
- Test-engineer should directly cover `residentDecorationLayout` with a non-default body anchor and verify badge and halo geometry.
- Device performance and visual verification remain pending a native development build.

## Test-engineer evidence

- Added focused public-interface coverage in `tests/renderer/drawPlan.test.ts` for interleaved static/foreground tile order, hidden layer exclusion, object/resident base-Y sorting and ties, foreground object ordering, visible badge/focused-effect data, object/resident culling, all eight Tiled H/V/diagonal corner mappings, and batching 200 transformed cells into one matching texture/transform batch.
- `npm test -- --runInBand tests/renderer/drawPlan.test.ts`: **1 suite, 13 tests passed**.
- At the first test handoff, typecheck was blocked by the issue 0015 app adapter mismatch at `app/index.tsx:244`; that mismatch was subsequently fixed and full workspace typecheck now passes (see final verification below).
- Android Hermes export was deferred until the issue 0015 adapter landed; export now passes (see final verification below).

## Tech-lead review

- **Medium — anchor-relative resident decoration placement** (`src/engine/renderer/CommunityMapRenderer.tsx:331-350`): the badge and focus halo offsets are calculated from `anchor.y - bodyFrame.height` and `anchor.y - bodyFrame.height * 0.45`, while `placeAsset()` permits a manifest body anchor other than bottom-center and derives the rendered sprite origin from that anchor. Such a body renders at a different top/center than these decorations, so the badge can float far above/below the resident and the halo can be off-center. Derive both decorations from the actual `placeAsset(body, anchor, 1)` rectangle (or an equivalent shared placement) and add a non-default-anchor regression case.
- **Remediation handoff:** `residentNodes` derives `visibleBody` with `placeAsset(body, anchor, 1)` and places both decorations relative to that rectangle. The resident shadow remains anchored at `anchor`. No test or typecheck was run in that developer task; the requested non-default-anchor regression was added and verified in the final focused verification below.
- The renderer input contract contains only the resident ID, appearance ID, world position, display-ready badge label, and optional display-only effect; no account or credential fields are passed to the renderer.
- Draw-plan ordering, culling, visible foreground handling, nearest sampling, and transformed-tile grouping match the issue. The 13 focused tests cover all eight flip mappings and a 200-cell batch; no native performance or runtime draw verification is available.
- No production files were changed and no checks were run during that review. At that point the issue 0015 app adapter was still pending; it has since been fixed and verified (see final focused verification below).

## Final focused verification

- Added `tests/renderer/residentDecorationLayout.test.ts`, which uses `placeAsset` with a body anchor at `{ x: 8, y: 10 }` and verifies the resulting body rectangle, badge rectangle/text position, and focused halo geometry.
- `npm test -- --runInBand tests/renderer/drawPlan.test.ts tests/renderer/residentDecorationLayout.test.ts`: **2 suites, 14 tests passed**.
- `npm run typecheck`: passed after issue 0015 updated the app adapter.
- `npx expo export --platform android --output-dir .tmp/android-export-m2c1-anchor`: passed; Android bundle contains 1,932 modules and 54 assets. Hermes bytecode is `.tmp/android-export-m2c1-anchor/_expo/static/js/android/entry-202b31ce82a89a54f25bf9eb4cc3460e.hbc` (**4.5 MB**).
- Export settings and temporary bytecode files were redirected to workspace `.tmp` because the default host settings and temp paths are not writable in this environment.
- Native renderer performance and visual behavior remain unverified without a development build/device.

## Tech-lead re-review

- **Resolved:** The previous Medium anchor-placement finding is fixed. `residentNodes` passes the actual `placeAsset(body, anchor, 1)` rectangle to `residentDecorationLayout`; that helper derives the badge center/top and focus halo center/radius from the placed body rectangle. The regression test exercises a non-default `{ x: 8, y: 10 }` anchor and asserts the body placement and both decorations.
- **Default appearance:** Both built-in body manifests are 16×32 with anchor `{ x: 8, y: 30 }`. The new positions remain body-relative and preserve the badge/halo treatment, but move both decorations 2 map pixels down from the prior frame-height formulas because those formulas ignored the manifest's 2-pixel anchor inset. This aligns the badge gap and halo center with the actual placed frame. Native visual inspection is still unavailable.
- The original contract/data-minimization, composition-order, culling, tile batching, nearest-sampling, and all-eight-transform review conclusions remain unchanged; no additional findings were identified. The focused test count, typecheck result, and Android export evidence above are internally consistent. I made no production changes and ran no checks during this re-review.
