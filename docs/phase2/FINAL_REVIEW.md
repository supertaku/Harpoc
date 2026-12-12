# Phase 2 independent review

Reviewed on 2026-12-12 (Asia/Manila) by GPT-6.2 Sol with High reasoning effort. The review compares the working tree with the attached Phase 2 plan, the local scope, and the fail-closed vault ADR. It applies the standards and specification axes of the Matt Pocock code-review skill and the codebase-design vocabulary. The workspace has no Git metadata, so the baseline assessment and actual files were used in place of a commit diff and history.

## Initial findings

### Critical

No Critical defects were identified in the current fictional prototype. Native vault security verification remains pending, and the app keeps real Credential storage disabled.

### High

**H1. Premium Resident hit boxes are offset from their sprites. Verified from source and generated metadata.**

- Evidence and modules. The adult default uses a 16×32 source frame at atlas `(288, 0)` and an anchor at `(8, 32)`. `residentHitBoundsForAsset` falls back to the entire source rectangle and subtracts the anchor, putting the hit area at `x = 280` relative to the Resident. `placeAsset` positions the visible sprite at `x = -8`. `app/index.tsx` uses the erroneous hit area for the gesture worklet. [Resident hit test](../../src/engine/interaction/residentInteraction.ts) · [Rendering placement](../../src/assets/rendering/placement.ts) · [LimeZu manifest](../../assets/manifests/limezu.json)
- Expected. Tapping the rendered sprite selects it and initiating a drag within its visible bounds captures it.
- Correction. Build the default hit rectangle with a frame-local origin `(0, 0)` and the frame dimensions. Keep explicit collision bounds in that same coordinate space.
- Verification. Add a hit test with a source rectangle beginning at `x = 288` and exercise a tap and valid/invalid drops in a premium development build.

**H2. The generated registry can break a clean checkout without purchased assets. Verified from source and ignore rules.**

- Evidence and modules. The reviewed ready registry contains static `require()` calls to ignored PNGs, and both the texture registry and provider import it. Package `start`, `android`, and `ios` invoke Expo directly. If the ready registry is included with otherwise clean source, Metro must resolve files that the checkout lacks. The verified placeholder baseline predates the ready registry. The explicit `prepare --mode=placeholder` CLI can recover the workspace. [Generated registry](../../src/assets/premiumAssetBundle.ts) · [Pack selection](../../src/assets/providers/builtInAssetProviders.ts) · [Ignore rules](../../.gitignore) · [Package scripts](../../package.json)
- Expected. A checkout without the purchased packs can launch and export in placeholder mode through its documented default entry point. Explicit premium mode fails clearly when its required input is unavailable.
- Correction. Supply a placeholder-safe default module or initialize it automatically before bundling. Keep generated source, PNGs, and status consistent with the chosen mode.
- Verification. Export from a clean fixture with neither purchased input nor generated output. Verify that an explicit premium prepare fails with missing input and that the prepared premium checkout exports with its assets. Check tracked paths when Git metadata is available.

**H3. Public distribution of the selectable character sheets needs clarification. Verified license ambiguity.**

- Evidence and modules. The supplied licenses and official listings permit project use and require credit while restricting asset redistribution. Harpoc ships cropped compositing layers as individual runtime images for an end-user-selectable catalog. The wording reviewed does not resolve how the rights holder treats public distribution of this catalog. The app provides LimeZu credit and links. The generator installer was excluded from the inspected export. [License evidence](ASSET_LICENSES.md) · [App credits](../../src/features/credits/CreditsModal.tsx) · [Modern Exteriors](https://limezu.itch.io/modernexteriors) · [Modern Interiors](https://limezu.itch.io/moderninteriors) · [Character Generator](https://legendaryswordsman2.itch.io/character-generator)
- Expected. Public premium distribution has a documented basis for including the selectable layers and complies with the creator's attribution and redistribution terms.
- Correction. Obtain clarification from the rights holder before publishing a build with this catalog. Keep local paid inputs and derived images out of public source and retain the current offline artwork handling.
- Verification. Record the clarification and audit the release payload for the agreed assets, notices, and exclusion of raw sources and desktop tools.

### Medium

**M1. Focus and gesture targets can use stale spawn positions after a Scene change. Verified from source.**

- Evidence and modules. `focusResident` prefers `initialResidentPositions` over the current renderer snapshot. A draft, changed appearance, or selection can also make the `renderResidents` effect publish targets from the initial override again. Renderer snapshot publication is inside the active simulation loop, so the parent can miss the normalized initial points entirely under reduced motion. [App scene and focus state](../../app/index.tsx) · [Renderer simulation](../../src/engine/renderer/CommunityMapRenderer.tsx)
- Expected. Camera focus and pointer hit testing use the Resident's current rendered position, including while movement is paused.
- Correction. Apply initial positions only during scene mount. Publish the resolved spawn snapshot independently of simulation ticks and keep one current position source for focus and gestures.
- Verification. Test focus and tap immediately after enter/exit with reduced motion, then repeat after movement and an Appearance draft change.

**M2. One position store mixes interior and exterior coordinates. Verified from source.**

- Evidence and modules. The app merges interior snapshots into `residentPositionsRef`. The explicit Outside path replaces the visitor's position with a named exterior return point. Focusing or summoning a different Resident from inside remounts the exterior with the other Resident positioned correctly but leaves the visitor's interior coordinates in the seed map. All IDs still occur at most once in the mounted renderer. [App scene transitions](../../app/index.tsx) · [Simulation seeding](../../src/engine/simulation/communityResidents.ts)
- Expected. Every route that changes Scenes preserves or assigns valid Scene-specific coordinates. Following a Resident shortcut or using search from inside should not move an unrelated Resident to an arbitrary exterior tile.
- Correction. Preserve positions by Scene or apply the same explicit visitor return rule on every exit. Keep the transition local to one display-only module so the behavior shared by doors, shortcuts, and summon can be tested through one seam.
- Verification. Enter through each door, move the visitor, then leave via the door, a shortcut, and a summon for another Resident. Check return coordinates and uniqueness after repeated and reduced-motion transitions.

**M3. The studio provides item thumbnails without the requested assembled preview. Verified from source, responsiveness untested.**

- Evidence and modules. The editor draws the south-facing preview frame of one part per choice. The world renderer receives draft updates behind the modal. The editor has no assembled preview or user controls for front, side, rear, idle, or walk. The supported option groups include nine adult tones, seven eye variants, 24 hair choices, 24 whole outfits, and ten accessories. The source pack has separate child layouts and the selected outfits are integrated sheets. [Editor](../../src/features/customization/AppearanceEditor.tsx) · [Character source mapping](CHARACTER_ASSET_MAPPING.md)
- Expected. Users can inspect the composed draft from multiple directions and switch between idle and walk before saving.
- Correction. Use the existing appearance resolver, frame map, and nearest-neighbor placement for one composed preview inside the studio. Keep the unsupported child and independent top, pants, and footwear options out of the premium catalog.
- Verification. Check all facing controls, preview versus saved layers, cancel/reset, broad and tall accessories, animation clipping, and small-screen accessibility on a device.

**M4. Environmental animation and additional interaction cues remain incomplete. Verified from source.**

- Evidence and modules. The exterior references `prop.fountain.static`. The premium animation definitions cover four-direction idle and walk, and the existing renderer provides ordinary drag offset, shadow, and selection halo. There is no verified environment sequence, dedicated drag lift/landing or summon appearance effect, or contextual animation. The AppState and reduced-motion controls cover simulation and camera/modal transitions. [Exterior map](../../assets/maps/premium-community.json) · [Animation adapter](../../src/engine/renderer/appearanceAnimation.ts) · [App lifecycle controls](../../app/index.tsx)
- Expected. Phase 2 includes a restrained verified environment sequence with lifecycle suspension and subtle interaction cues where compatible.
- Correction. Map one verified environment sequence with an available static frame and gate playback by visibility, app state, and reduced motion. Keep drag or summon feedback short and use existing art only where the action matches.
- Verification. In a development build compare the effect in view, off-screen, backgrounded, and with reduced motion. Document or exercise vault locking once the vault exists.

**M5. Native visual, performance, and security verification is pending. Untested on device.**

- Evidence and modules. The review inspected the exported JS bundle and metadata, selected images and frame data, and local contact-sheet paths. It found no recorded app runtime capture, APK, emulator run, or device measurement. CPU/GPU memory, lifecycle behavior, and accessibility interaction cannot be inferred from PNG bytes, TypeScript, Jest, or Metro export. [Baseline tool limits](BASELINE_ASSESSMENT.md)
- Expected. Device captures validate the environment, animation, Studio, and transitions. Measurements support the requested load scenarios and a native build verifies encrypted storage and key access before any real Credential is accepted.
- Correction. Run the planned native development-build, screenshot, lifecycle, performance, and fail-closed checks when the platform toolchain is available.
- Verification. Record device/OS and build identity, captures of every required journey, the measured scenarios, `PRAGMA cipher_version`, and protected key and lock behavior. Keep production and security validation pending meanwhile.

### Low

**L1. Invalid ready manifests lack an explicit runtime recovery path. Verified from source.**

- Evidence and modules. `AssetRegistry.selectProvider` rejects on validation failure. The app's provider effect has a `.then` with no rejection handler. Build preparation validates generated manifests, so the validated working tree is unaffected, but a mismatched local manifest leaves the map unloaded. [Registry](../../src/assets/registry.ts) · [Pack-loading effect](../../app/index.tsx)
- Expected. A failed premium provider selection has a visible recovery path in the prototype.
- Correction. Surface a safe pack-load error and allow recovery through the placeholder provider. Keep explicit premium build failure distinct from runtime recovery.
- Verification. Simulate a rejected premium provider and check that placeholder mode still displays the community.

**L2. Implementation status and source mapping documentation lag the workspace. Verified during review.**

- Evidence and modules. The root status and README still said the paid packs were unsupplied and unintegrated. Character mapping still described runtime support as absent despite the generated manifest. [Root status](../IMPLEMENTATION_STATUS.md) · [README](../../README.md) · [Character mapping](CHARACTER_ASSET_MAPPING.md)
- Expected. The documentation differentiates Phase 1 baseline evidence, Phase 2 implementation, untested device behavior, and release blockers.
- Correction. Update the implementation status, usage instructions, and mapping status using the final verification results. Record pack versions as unverified unless evidenced by the local source distribution.
- Verification. Cross-check documented scripts, counts, supported categories, and limitations against the final manifest and test output.

## Evidence checked

- The 16-pixel world uses 30×48 exterior cells and a 14×12 shared home. Map tests cover the tiles and objects, depth ordering, explicit markers, paths to doors, and plaza availability. Scene transitions in the app still require integrated runtime verification. A single shared furnished interior serves both mapped entrances. Additional templates, Family associations, and Family home instances remain outside the working visual prototype. [Exterior tests](../../tests/world/premiumCommunityMap.test.ts) · [Interior tests](../../tests/world/sharedHomeMap.test.ts)
- Appearance stores semantic IDs for body, eyes, hair, one whole outfit, and an optional accessory. Resolution keeps complete compatible core outfits and uses safe defaults or omits incompatible optionals. Selected adult layers supply 16×32 frames for four directions. Child frames and independent clothing layers are intentionally omitted. The prototype has no persistent Appearance or world-state store to migrate. [Appearance contract](../../src/contracts/appearance.ts) · [Resolver](../../src/assets/customization/resolveAppearance.ts) · [Animation tests](../../tests/renderer/appearanceAnimation.test.ts)
- Renderer projection passes display-safe Resident ID, Appearance, position, label, and focus treatment. The fictional search index uses display-safe labels and stable IDs. No Credential, vault key, private media, or Account or Family record reaches the engine. Vault authentication, Credential reveal/copy, imported images/GIFs, backups, and persistent Family/SSO associations are unavailable and could not pass full functional regression. SQLCipher configuration is declarative and real storage remains disabled. [Renderer projection](../../src/engine/renderer/residentProjection.ts) · [Vault ADR](../adr/0001-fail-closed-vault-feasibility.md)
- The final pipeline produced 93 definitions and 92 unique source and output PNGs. I matched all 92 curated output SHA-256 values in the premium Android JavaScript export and zero in the placeholder export. The premium export contains 176 PNGs and two XML assets. The export includes no source archive, installer, contact sheet, or unused resolution set. Git history and signed release artifacts remain unavailable. [Final verification and packaging](#final-verification-and-packaging)
- Summing `width × height × 4` once per premium texture path gives 7,899,136 bytes if the whole selected set were decoded once. The LRU byte and entry caps apply to reusable images. Active textures, React/Skia objects, and native allocations are separate. Existing culling and per-Scene remounting help contain work. Device load and memory limits remain unmeasured. [Texture cache](../../src/assets/textureCache.ts) · [Renderer](../../src/engine/renderer/CommunityMapRenderer.tsx)

## Remediation review, 2026-12-12

The table evaluates the fixes against the original findings. Source confirmation and local packaging evidence are recorded separately from device checks.

| Finding | Follow-up assessment | Remaining verification |
| --- | --- | --- |
| H1 · Atlas frame hit geometry | Fixed in source. The default rectangle now starts at `(0, 0)` with the frame dimensions. The regression fixture uses `frame.x = 288` and hits a point inside the visible sprite. | Tap and drop in a premium development build. |
| H2 · Checkout without premium files | Fixed for the documented npm entry points. `prestart`, `preandroid`, `preios`, and the automatic export run preparation before Expo. I ran automatic preparation against the real selection in a fresh fixture without paid inputs or generated code. It created the disabled registry with an empty source table and validation passed. Explicit premium mode exited 1 with `asset source directory does not exist`. The final placeholder export contains 86 assets and none of the 92 curated premium hashes. | Take the documented startup path on a fresh checkout with a device. Direct `npx expo` bypasses the npm preparation scripts. Git history remains unavailable. |
| H3 · Public rights for the dynamic catalog | Open as a public distribution condition. The dynamic collection and reviewed license wording are unchanged. | Record permission or adjust what a public build distributes before release. |
| M1 · Live focus and hit positions | Fixed in source. Focus reads the live position snapshot first. The renderer publishes normalized spawn points on mount, including when simulation is paused. The redundant parent effect that could overwrite those points was removed during follow-up. | Verify live camera focus and tap targets after loading and after a Scene transition with reduced motion enabled. |
| M2 · Interior coordinates on return | Fixed for the reviewed routes in source. Door exit, shortcut to another Resident, summon, and pack switch assign an exterior return point for the visitor. Summoning the visitor sends that Resident to the exterior plaza. The active renderer still receives unique Resident IDs. The Home shortcut requires a ready LimeZu provider so fallback packs stay on their supported exterior map. When no LimeZu provider is available, the map hint reports that Home requires local premium assets. | Exercise enter/exit via both entrances, then a shortcut and a summon from the interior, using repeated transitions. Verify Home availability in each pack. |
| M3 · Assembled Studio preview | Added a composed draft preview with four directions and idle/walk controls. It uses the Appearance resolver, pose rectangles, nearest-neighbor sampling, and a shared preview cache capped at 24 entries and 4 MiB of estimated decoded data. Reduced motion shows the first frame without scheduling the preview interval. The app also passes AppState through the editor to pause the interval when inactive. The sheet-identity fix is documented under H4. | Check visible options against the composed layer, saved rendering, reduced motion, backgrounding, and controls on a device. |
| M4 · Environment and interaction animation | One premium environmental sequence has been added, reviewed separately below. Directional idle/walk is implemented and the additional Resident interaction animations remain partial. | Exercise ambient playback and lifecycle gates on a device. Establish and test any added Resident interaction sequence. |
| M5 · Native and performance evidence | Pending toolchain and device access. | Record native visual, lifecycle, security and performance results. |
| L1 · Rejected provider | Open at review. The app provider effect has no explicit reject handler. | Verify a deliberately rejected premium manifest recovers through the placeholder provider. |
| L2 · Documentation | The release documentation is being reconciled with the final build and test evidence. | Check the status and usage documentation against the final results. |

### Finding from follow-up

**H4. An uncached Studio layer could cache its previous image under the new asset. Verified and fixed in source.**

- Evidence and modules. The first composed preview keyed each `PreviewSprite` only by compositing slot. Skia's `useImage` retains its previous image until the new decode resolves. On an uncached selection, the preview can cache that old image under the new pack-relative texture path. The shared cache then gives the previous image precedence over the correctly decoded one and can affect the matching thumbnail. [Preview](../../src/features/customization/CharacterPreview.tsx) · [Preview cache](../../src/features/customization/appearancePreviewCache.ts)
- Expected. Each texture path uses only its own decoded image, including when the user changes an option before decoding completes.
- Correction. The preview now uses a key from provider, slot, and texture path. This remounts its image hook when the sheet changes and keeps it mounted when the animation advances within the same sheet. The key regression checks identity across those three inputs.
- Verification. Source and the key regression cover the remount mechanism. On a device, select three uncached textures for one slot quickly, then select the second again. Compare thumbnail and composed preview after each load. Repeat for body, hair, and outfit. Verify direction and frame changes within a texture keep the same image. [Sprite identity test](../../tests/features/customization/appearancePreviewCache.test.ts)

## P2-M15 focused review, 2026-12-12

- I compared the selected 48×32 PNG to the publisher's 16×32 source GIF. The GIF reports three 100 ms frames. Each GIF frame's visible pixels match the RGB values and position of its corresponding 16×32 PNG slice. Visible colors differ when compared against an adjacent slice. The PNG retains additional semitransparent glow pixels. The pipeline copies the 791-byte PNG unchanged, bringing the validated selection to 93 definitions and 92 unique PNGs. At four bytes per pixel the sheet represents 6,144 decoded bytes. [Selection](../../scripts/assets/limezu-selection.json) · [Frame metadata](../../src/engine/animation/environmentAnimations.ts)
- The home map authors a 16×32 rectangle at `(104, 0)` and refers to the sequence by semantic ID. The draw plan sorts by its lower edge with the other world objects and culls it outside the planned bounds. The renderer uses a nearest-neighbor Atlas and looks up one sheet through the existing bounded texture cache. The current scene has one animation instance. The draw path is gated to LimeZu and the shared home. [Map marker](../../assets/maps/interiors/shared-home.json) · [Draw plan](../../src/engine/renderer/drawPlan.ts) · [Renderer](../../src/engine/renderer/CommunityMapRenderer.tsx)
- AppState supplies the active flag and reduced motion chooses frame zero without scheduling an interval. Frame order, nominal timing, gating logic, and the map draw-plan path have focused test coverage. Actual rendering and transitions remain unverified on a device. [Animation tests](../../tests/animation/environmentAnimations.test.ts) · [Draw plan tests](../../tests/renderer/drawPlan.test.ts) · [Home map tests](../../tests/world/sharedHomeMap.test.ts)

**M6. The initial off-screen gate could retain an obsolete camera sample. Verified and fixed in source.** The initial ambient sprite read `renderCamera`. The renderer's 75 ms camera publication throttle discards intermediate updates without a trailing publication. A gesture ending inside the throttle interval could leave playback running off-screen or paused on-screen until the next camera move. The final candle renderer calculates viewport intersection from the live camera SharedValue on the UI thread and publishes changes only when the boolean visibility changes. Coarse draw culling retains its original throttle. The viewport helper has coverage for translated and zoomed views. Verify edge crossings on a device, including a short pan or pinch ending inside 75 ms. [Camera publication and candle gate](../../src/engine/renderer/CommunityMapRenderer.tsx) · [Viewport tests](../../tests/animation/environmentAnimations.test.ts)

**L3. The initial candle loader could accept an unrelated fallback sheet. Verified and fixed in source.** `useAssetTexture` resolves through manifest fallbacks. If the curated candle were absent while the map marker remained, the initial renderer could sample the candle's frame rectangles from the fallback texture. The final draw and timer require both the exact configured definition ID and a loaded image. An absent selected sheet omits the decoration. End-to-end behavior with an intentionally omitted sheet remains untested. [Registry resolution](../../src/assets/registry.ts) · [Candle renderer](../../src/engine/renderer/CommunityMapRenderer.tsx)

No M15 code findings remain open. Device playback, off-screen transitions, backgrounding, and reduced motion still need hands-on verification. Vault-lock integration remains pending with the native vault.

## Final verification and packaging

The final focused run passed 60 tests across 11 suites. The full run passed 248 tests across 35 suites, with one test skipped. The focused count overlaps the full run. TypeScript, both 126-definition fallback manifests, and the 93-definition premium pack passed validation. Premium preparation was restored after the placeholder export.

| Refreshed Android JavaScript export | Modules | Metro assets | Files | Hermes bytes | Total bytes | Curated PNG hashes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `.tmp/phase2/export-placeholder` | 2,015 | 86 | 88 | 4,702,689 | 4,739,355 | 0 |
| `.tmp/phase2/export-premium-final` | 2,107 | 178 | 180 | 4,801,875 | 5,048,548 | 92 of 92 |

I independently matched the candle's SHA-256 `133e255a1102af75c1e2626e46300b7b066d1cd69efa80309a4bd5d67b97cf6b` exactly once in the premium export and zero times in the placeholder export. Android export assets are PNG or XML, so the reference GIF is absent. The placeholder Hermes SHA-256 is `038c05d534061838d33f5d016cc2357e2cfce0e3436c492be4336043eb043ab5`. The premium Hermes SHA-256 is `23e52415fb394ea15523715518771832084c99beb4eb6e0400df9409531c3845`.

The reviewed code has no unresolved High finding for local use. Runtime recovery from an invalid ready manifest remains a Low finding. Public premium distribution still depends on license clarification. Native launch, screenshots, performance, and vault security remain pending.
