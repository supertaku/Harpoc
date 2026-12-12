# M5-B — Customization preview and placeholder options

Status: ready-for-human

## Expected behavior

Add an accessible in-memory customization flow for the selected fictional Resident. Show a live character preview and selectable body, hair/palette, top, pants, footwear, and accessory options available from the active provider. Confirming a choice updates that resident's Appearance without changing its Resident ID or account association. Provide a sensible empty state when a provider has no option for a slot. Add original generated placeholder variants sufficient to demonstrate body, hair color, clothing, footwear, glasses, and earrings. Do not add persistence or introduce premium assets.

The confirmed Appearance must also be visible on that Resident in the community. The current `ResidentRenderData` carries only `appearanceId`, and `CommunityMapRenderer` draws fixed `ASSET_IDS`; therefore extend the display-only projection and renderer composition in this issue. Keep the M5-A `Appearance` contract and `resolveAppearance` implementation unchanged. Pass only visual Appearance data to the renderer; do not pass `accountId`, family data, credentials, vault state, file paths, or persistence handles.

The app owns an in-memory committed map from fictional `ResidentId` to `Appearance`, plus the draft while the editor is open. Editing changes only the draft. Cancel discards it; confirm commits it to the selected `ResidentId` only, retaining the existing Resident ID, account association, display label, position, and simulation state. The selected provider's validated manifest is the source for editor options and renderer resolution. Missing slot options show an accessible empty state. Custom appearance parts must not be silently replaced by unrelated default animation layers; use matching animation layers when applicable and retain the selected static part otherwise.

## Dependency order

1. Generate and validate the built-in placeholder options in both development packs, including static Metro texture mappings. Keep semantic IDs, layer order, offsets, compatibility, and declared palette variants consistent with the existing M5-A resolver.
2. Extend the safe resident-render projection and renderer to compose the supplied Appearance against the active validated manifest using the existing `resolveAppearance`. Load only referenced additional textures through the registered static texture sources and existing bounded cache; do not load every manifest asset. Preserve selected custom layers when the current animation catalog has no matching variant.
3. Add the accessible editor and app-level selected-Resident wiring. Derive choices from the active manifest, preview through the same composition path, and apply confirmed appearances to the in-memory map only.

Do not start editor/app wiring against invented option IDs before step 1 publishes the manifests. Renderer and editor work can proceed in parallel only after they agree on the display-only `ResidentRenderData` appearance field and editor callbacks.

Shared interfaces for parallel work:

- Add `ResidentRenderData.appearance: Appearance`, where `Appearance` is visual-only. Preserve the existing renderer allowlist: do not add `accountId`, `familyId`, credential/vault data, or other `ResidentDisplayData` fields.
- `AppearanceEditor` is a controlled editor with props `{ manifest: AssetManifest; appearance: Appearance; onDraftChange(appearance: Appearance): void; onConfirm(): void; onCancel(): void }`. The `appearance` prop is the app-owned draft currently shown by the live preview. The app keeps the committed per-Resident map and draft; `onConfirm` commits that draft for the selected ID, while `onCancel` discards the draft and closes the editor.

## Files

- Asset catalog task: `scripts/assets/generate-placeholders.cjs`, `assets/manifests/placeholder.json`, `assets/manifests/alternate.json`, generated files under `assets/placeholder/textures/characters/` and `assets/alternate/textures/characters/`, and `src/assets/textureSources.ts`.
- Renderer task: `src/contracts/resident-rendering.ts`, `src/engine/renderer/residentProjection.ts`, `src/engine/renderer/CommunityMapRenderer.tsx`, and `src/assets/registry.ts` only if needed for an active-manifest accessor.
- Editor/integration task: `src/features/customization/AppearanceEditor.tsx`, `app/index.tsx`, and focused tests owned by the test-engineer under `tests/assets/`, `tests/renderer/`, or `tests/features/` as appropriate. The component follows the controlled props above; only app state commits the draft to the selected Resident ID.
- `AssetRegistry` may expose a small `getActiveManifest()` accessor for the already validated selected manifest, throwing the existing no-provider-selected error before selection. Reuse this rather than loading an independently selected manifest that could disagree with the renderer's active provider.
- Do not edit `src/contracts/appearance.ts` or `src/assets/customization/resolveAppearance.ts`; their M5-A interface and fallback behavior are the source of truth.

## Dependencies

- M4-D resident selection/UI.
- M5-A appearance model and resolver.
- M1 manifest/provider interface.
- M4-A animation definitions; custom assets must remain visible when no matching animation-layer variant exists.

## Validation

- Validate both generated manifests with the canonical validator and `npm run validate:assets`; verify every declared variant references a registered texture and compatible layer/body metadata.
- Test-engineer verifies the active manifest accessor follows provider selection, appearance change preserves the selected Resident ID/account association and changes no other Resident, invalid provider options are rejected or resolved by the existing resolver, and custom layers remain selected when default animation layers do not match.
- Run focused appearance/projection/renderer-source tests, `npm run typecheck`, the full Jest suite after the M3–M5 code slice, and Android Hermes export.
- Native accessibility and visual behavior remain pending device validation.
- Android Hermes export is a JavaScript bundle check only; it does not verify native rendering, touch behavior, or accessibility.

## Handoff

Implementers own one bounded task at a time with the file ownership and dependency order above; they do not write or run tests. The test-engineer owns tests and verification. Tech-lead reviews M3–M5; document-writer updates implementation status, known limitations, and test report. Keep appearance state in memory and display-only. Native accessibility and visual behavior require device validation.

### Asset catalog verification

- The first M5-B asset task added generated body, hair, top, pants, footwear, glasses, and earrings choices to both built-in development packs while preserving existing semantic IDs.
- `npm run validate:assets` passed; the canonical validator checked 126 assets in each pack.
- A source/metadata check confirmed every non-animation character asset has a static Metro mapping and every declared palette variant resolves to a registered asset with matching layer order, body type, and compatibility metadata.

### M5-B implementation and verification

- Added `ResidentRenderData.appearance`, the validated active-manifest accessor, per-resident appearance resolution, and bounded cached loading of only referenced custom textures. The renderer keeps custom body/clothing/accessory layers static when no matching animation exists; matching default layers use synchronized animation frames.
- Added the controlled `AppearanceEditor` and app-owned in-memory appearance map/draft. Apply updates only the selected Resident ID through `updateAppearanceForResident`; Cancel discards the draft. The community renderer shows the live draft preview.
- Focused verification after compatibility remediation: `npm test -- --runInBand tests/features/customization/appearanceOptions.test.ts tests/features/customization/appearanceState.test.ts tests/assets/appearance.test.ts tests/assets/registry.test.ts tests/assets/manifest.test.ts tests/assets/textureSources.test.ts tests/renderer/residentProjection.test.ts tests/renderer/appearanceAnimation.test.ts tests/interaction/residentInteraction.test.ts` — **9 suites, 72 tests passed**.
- The `getAppearanceLayerOptions` regression adds a standalone undeclared top asset to the validated placeholder manifest. Core outfit mode excludes it while retaining a compatible declared option; optional mode allows it. The first run failed because the public helper was absent, then passed after the editor owner added and wired it.
- Full Jest: `npm test -- --runInBand` — **22 suites passed, 179 tests passed, 1 skipped**. The skipped check is the Windows symlink case blocked by `EPERM`.
- TypeScript: `npm run typecheck` — passed.
- Asset validation: `npm run validate:assets` — passed; 126 assets checked in each built-in pack.
- Android Hermes export: `npx expo export --platform android --output-dir .tmp/android-export-m5b-remediation` — passed with **2,000 modules, 86 packaged assets, 4.6 MB**. `TEMP`, `TMP`, `TMPDIR`, and `EXPO_HOME` were redirected to workspace-local `.tmp` directories after the default external temp path returned a sandbox permission error; `EXPO_OFFLINE=1` and telemetry disabled. This verifies a JavaScript bundle only, not an Android APK or native rendering.
- Test-first seams for `updateAppearanceForResident` and `applyMatchingAnimationLayers` first failed because their modules were absent, then passed after the original implementation owners added and wired the helpers.
- The package does not include React Native Testing Library or `react-test-renderer`; Modal interactions and screen-reader behavior were not directly exercised by component tests. Native visual/accessibility checks remain pending an Android/iOS development build and device.
- Appearance data remains fictional, in-memory, and display-only. No account, credential, vault, or persistence fields enter renderer props.

### Tech-lead review — integrated M3–M5 slice

- **Resolved Medium finding — core outfit options could be shown even though the resolver rejected them.** The editor now uses `getAppearanceLayerOptions()` at `src/features/customization/AppearanceEditor.tsx:41–57`; top, pants, and footwear require declared compatibility at their call sites (`:177–179`), while glasses and earrings retain optional compatibility (`:180–181`) and hair handling is unchanged. The helper excludes an asset with missing compatibility when declaration is required and filters declared lists against the selected body's type. The regression in `tests/features/customization/appearanceOptions.test.ts` adds an unreferenced top without `compatibleBodyTypes` to a manifest that still passes canonical validation, then verifies it is excluded from core options but permitted in optional mode. This closes the mismatch with the resolver's explicit requirement for core outfits (`src/assets/customization/resolveAppearance.ts:225–230`).
- No additional blocking findings were identified in the reviewed M3-C, M4-A/B/C/D, or M5-A/B source and tests. In particular, the M4-D worklet leaf helpers now appear before exported worklets that capture them in `src/engine/interaction/residentInteraction.ts:61–115`, addressing the recorded initialization-order failure. No production or test files were changed by this review.
- Review scope used the M3–M5 issue file ownership because this workspace has no `.git` repository. Existing issue evidence records passing focused/full Jest, typecheck, asset validation, and Android Hermes export; this review ran no checks. Native rendering, gestures, screen-reader behavior, and device performance remain unverified. The independent final GPT-6.2 Sol review remains separate and pending.
- Documentation follow-up: `docs/IMPLEMENTATION_STATUS.md` still says the M5-B editor/options are pending, so the document-writer should reconcile it with the completed implementation and issue 0013 evidence.

### Tech-lead re-review — compatibility remediation

- Confirmed the helper requires an explicit `compatibleBodyTypes` declaration for the editor's top, pants, and footwear options, and each declaration must include the selected body's type. The three core slot call sites pass `true`. Glasses and earrings pass `false`, matching the resolver's optional-selection policy; hair continues to use the same optional compatibility policy.
- The focused evidence covers a validated manifest with a standalone undeclared top, exclusion in core mode, and inclusion in optional mode. The recorded focused run passed **9 suites, 72 tests**; the full Jest run passed **22 suites, 179 tests, 1 skipped**. Recorded typecheck, asset validation, and Android Hermes export also passed. Native rendering and accessibility remain unverified.
- No remaining compatibility finding. Canonical status remains `ready-for-human`; the independent final GPT-6.2 Sol review remains separate and pending.
