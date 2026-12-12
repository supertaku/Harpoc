# M5-A — Appearance model and compatible composition

Status: ready-for-human

## Expected behavior

Define a stable `Appearance` value for one Resident and a pure resolver that turns it into ordered semantic asset layers. Support body, hair, top, pants, footwear, accessories, and explicit pre-colored palette variants where the active provider offers them. Enforce body-type compatibility, at most one asset per compositing layer, valid asset references, and manifest layer ordering. Missing or incompatible selections resolve to a documented safe fallback rather than producing a partial or invalid character.

The appearance model contains visual asset IDs and a stable appearance ID only. It contains no credential data, raw file paths, vault keys, or account retrieval state. Keep saves in memory until a verified persistence design is available; do not claim database persistence.

## Files

- `src/contracts/appearance.ts`
- `src/assets/customization/resolveAppearance.ts`
- `src/assets/validation/manifest.ts` and `src/assets/types.ts` only for the minimum metadata required for selectable palette/accessory variants.
- Focused tests are owned by the test-engineer phase under `tests/assets/`.

## Dependencies

- Existing `AssetDefinition`, provider, and manifest contracts in M1.
- `AppearanceId` and `ResidentId` terminology in `GLOSSARY.md` and `src/contracts/world.ts`.
- No dependency on vault or database work.

## Validation

- Verify valid layer composition, body compatibility, palette choice resolution, accessory layering, missing IDs, duplicate layers, and safe fallback behavior using both packs.
- `npm run typecheck` passes.

## Handoff

### Implemented interface

- `Appearance` in `src/contracts/appearance.ts` stores a stable appearance ID, semantic body/hair/outfit/accessory asset IDs, and optional palette names keyed by the base semantic asset ID. It contains no Resident/account/credential/vault state or paths.
- `resolveAppearance(appearance, manifest)` is synchronous and side-effect free. The caller passes the currently selected provider's loaded manifest. It returns the provider ID, composited layers with their asset definitions and fallback metadata, and structured resolution issues. Layers follow the selected body's manifest `layerOrder` and contain at most one asset per layer.
- The first fully valid declared `characterCombination` is the safe default. Missing/incompatible body or required outfit IDs use the compatible combination for that body type; if none exists, the whole core appearance falls back to the safe default. If the manifest has no complete safe combination, resolution returns no layers instead of drawing a partial character. Optional invalid hair/accessory assets are omitted, so they cannot make the core body/outfit composition invalid.
- `AssetDefinition.paletteVariants` maps a palette slug to a pre-colored semantic asset ID. The resolver only substitutes a variant from the active manifest. `supportedPalettes` alone does not create a selectable pre-colored asset. Validation checks that mapped assets exist, are character assets, preserve layer order/body type/body compatibility, and are listed in `supportedPalettes` when that list is present.
- Neither development manifest currently declares `paletteVariants`, so palette requests safely retain the base asset and report `unsupported_palette`.

### Validation handoff

The developer did not edit or run tests. Test-engineer coverage uses both development packs and the public resolver/validator seams for stable ordering, one item per layer, compatible and incompatible body/outfit combinations, missing body/outfit IDs, fallback to the declared standard combination, optional hair/accessory omission, available/unavailable palette variants, and validator errors for absent or incompatible palette references.

`npm run typecheck` was run. The appearance contract/resolver/validator produced no TypeScript diagnostics. The workspace-wide command remains blocked by a concurrent M2 integration diagnostic in `app/index.tsx:244` (`ResidentDisplayData` lacks the newly required `badgeLabel` field on `ResidentRenderData`); that file is outside this issue's ownership.

### Test-engineer evidence

- Added `tests/assets/appearance.test.ts`, exercising the public `resolveAppearance` function and `validateAssetManifest`.
- Focused coverage checks both built-in packs for valid composition, manifest layer ordering, and one asset per layer; declared compatible fallback after a body/outfit conflict; body palette selection from an explicit in-pack variant; unsupported palettes; optional hair/accessory omission and duplicate layers; and safe combination fallback for missing body/outfit IDs.
- Palette metadata tests reject missing variant assets and variants that change body type or layer order.
- `npm test -- --runInBand tests/assets/appearance.test.ts`: **1 suite, 8 tests passed**.
- `npm run typecheck`: **blocked by the concurrent M2 app projection error** at `app/index.tsx:244` (`ResidentDisplayData` does not yet provide required `badgeLabel`). No diagnostics point to the M5-A implementation or its tests. Re-run after issue 0015 updates app projection.
- The feature tests initially exposed assumptions in the tests about the alternate pack's distinct layer order and fallback flags; expected values now follow the declared manifest order and stable selected asset IDs.

Ready for tech-lead review.

### Tech-lead review

- **Medium — stale body palette after full-combination fallback:** In `resolveAppearance`, a valid requested body palette sets `selectedBodyPalette` before outfit resolution (around lines 186–197). If an outfit has no compatible fallback, the later full-combination fallback replaces `body` (around lines 285–299) but leaves `selectedBodyPalette` unchanged. The resulting body layer can therefore report a palette as selected even though its `definition` is the fallback body. Clear the palette metadata on replacement, or re-resolve it against the fallback body's explicit mapping. Add a regression case with a palette-enabled body type absent from `characterCombinations` and an invalid outfit.
- No credential/account state enters the appearance contract or resolver. The resolver remains synchronous and side-effect free, uses declared compatible combinations, enforces a unique output layer, and returns an empty composition when it cannot produce a complete fallback.
- The focused test suite exercises both built-in packs and the main public behavior. Typecheck remains blocked only by the concurrent M2 app projection mismatch recorded above; it was not treated as an M5 finding.

### Medium finding remediation

- When an invalid outfit forces the resolver to replace the selected body with the safe default combination, it now clears the earlier body palette selection before constructing the result. The resolved body layer therefore reports a palette only when that palette variant remains its definition.
- Added a regression in `tests/assets/appearance.test.ts` for a palette-enabled `large` body type with no declared compatible combination, compatible pants/footwear, and one missing top. The default combination replaces the selected body, and the returned body layer has no stale `selectedPalette`.
- The review recorded the pre-remediation failing behavior: the resolver selected a palette on the requested body, replaced that body during default-combination fallback, then retained the palette metadata. This test phase began after the shared implementation already included the clear, so the regression could not be rerun against the pre-fix implementation without changing production code outside test ownership.
- Post-fix `npm test -- --runInBand tests/assets/appearance.test.ts`: **1 suite, 9 tests passed**.
- Re-review confirmed the fallback branch clears `selectedBodyPalette` before emitting the replacement body, and the regression asserts that the returned fallback body has no selected palette. No remaining M5-A findings.
