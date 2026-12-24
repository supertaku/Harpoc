# Test and verification report

This report preserves issue-scoped Phase 1 evidence and the latest Phase 2 integration verification. Focused counts overlap and are not additive to the full Jest run. Phase 2 verification was run on 2026-12-12; Android exports are JavaScript/Hermes bundles, not APKs or native builds.

## Android evaluation 0.7.0 — 2026-12-24

TypeScript passed. Jest passed 521 tests across 56 suites, with one skipped. The Kotlin checks passed: 57 site rules, 71 shared vault samples, 22 master password rules, 47 sign-in form cases and 15 backup files. Asset validation passed for 126 placeholder, 126 alternate and 641 premium definitions. Device checks and gaps are in [implementation status](IMPLEMENTATION_STATUS.md#android-evaluation-070--2026-12-24).

## Living town and Style — 2026-12-13

- Built and installed the [standalone Harpoc Evaluation APK](../apks/Harpoc-Living-Town-Evaluation-arm64.apk) using the dense fictional fixture and the isolated evaluation profile. The local file and installed base APK have SHA-256 `7A770ADFD91A0CD2D9804AFE070F0F133BEC197ED6D2D639BA3E7E5A112C7CBB`. The file is 54,179,511 bytes. Android build tools verified package `com.harpoc.app.uievaluation`, ABI `arm64-v8a`, the Android Debug signature and disabled backup. Keep this private evaluation build local.
- TypeScript and the three asset checks passed for 126 basic, 126 alternate and 350 LimeZu definitions. Jest passed 310 tests across 42 suites with one pre-existing skip. The 180-second seeded simulation with 120 Residents reached all four outer areas, used all 17 autonomous entrances without concurrent bookings, and exercised all seven gesture poses. Other tests check connectivity, doorway timing, summoned Residents, visible target selection and scene changes.
- Device checks across builds covered the overview, outer districts, two shared-home entrances and returns, drag and drop, Find and summon, in-world gestures, editor part selection, preview rotation, walking, Shuffle, Reset, Apply, Cancel and Android Back. The first passes exposed a covered bench, path and bank gaps, small accessory thumbnails, partial layer loading and clipped option rows. The final phone pass checked the updated map controls, full-screen Style, complete Hair rows, Basic controls, switching back to LimeZu, Find and summon, and entry and exit through Home. Local captures include `.tmp/organic/townComplete.png`, `.tmp/organic/hairComplete.png`, `.tmp/organic/overviewComplete.png` and `.tmp/organic/enterComplete.png`.
- After switching packs, using Style and visiting Home on the connected Android phone, a 12-second Market Square sample reported 2,100 Android window frames. Android gfxinfo reported p50 of 7 ms, p90 of 10 ms, p95 of 11 ms and p99 of 14 ms. It flagged zero janky frames by the current metric and 182 (8.67%) by the legacy metric. Total process PSS measured 495,492 KB, including 108,530 KB graphics. This short sample does not establish sustained Skia FPS, memory on lower-end phones or battery life. Physical pinch, screen reader behavior and other display sizes remain unverified.

## Community expansion — 2026-12-13

- Built the [standalone arm64 APK](../apks/Harpoc-Community-Expansion-Evaluation-arm64.apk) with HARPOC_EVALUATION_FIXTURE set to dense and the isolated android:evaluation build entry point. The 53,524,820-byte APK has SHA-256 7B2AB519B6EFAA23C91ACCD298CB69729CDA890010A5051C3D88CCEAC778855E. The Android build tools confirmed the Android Debug signature, com.harpoc.app.uievaluation, arm64-v8a and disabled backup. Keep this APK private.
- TypeScript and asset validators passed. Jest passed 294 tests across 41 suites with one existing skip. Coverage includes reachability of all 10,233 walkable cells, both home returns, safe crossings in both directions, ambient frame bounds, local errands, cross-town requests, 120 unique starting tiles and movement around obstacles.
- A separate local simulation of 120 fictional Residents across 3,000 steps of 50 ms exercised 13 activities. No occupied tile was blocked at any sample. Local art composites exposed a repeated sand corner in the water, court vegetation and an occluded ambulance. Those placements were corrected. The composites do not measure Android rendering.
- The connected 2311DRK48G accepted the update via adb install -r. Across iterations, device captures covered all district shortcuts, the selected Resident, filtered search with the keyboard open, summon from overview, drag and drop, Home, return and wardrobe. In-app checks used fictional data only. The first tour exposed clipping at West Pier and neighboring district labels at the northern boundary. The updated camera fits each destination and lets the shoreline remain visible above the controls. A separate label pass keeps a selection readable over conversations.
- The installed base APK matched the SHA-256 above. A 12-second Android gfxinfo sample at Market Square on the final build reported 1,536 window frames, p50 7 ms, p90 12 ms, p95 13 ms and p99 15 ms. Android flagged 0 janky frames with its current metric and 468 (30.47%) with its legacy metric. Process memory immediately afterward measured 374,643 KB total PSS, including 93,914 KB graphics. Local captures include .tmp/verifiedMap.png, .tmp/verifiedPier.png, .tmp/verifiedMail.png and .tmp/verifiedHome.png.
- These Android window statistics do not establish actual Skia animation FPS or sustained battery life. No physical pinch or screen reader session was tested.

## Market square evaluation — 2026-12-12

- The isolated normal fixture uses 36 fictional residents. Rebuild on the provisioned Windows workstation with HARPOC_EVALUATION_FIXTURE set to normal and run npm run android:evaluation. Copy the resulting release APK from android/app/build/outputs/apk/release/app-release.apk to apks/Harpoc-Market-Square-Evaluation-arm64.apk for local evaluation. The APK embeds restricted art and stays Git-ignored.
- The 52,714,146-byte APK has SHA-256 E7BD09D2F81408B9B27D57AA8BEBD0C9FD92D946574896802A5699119B775202. Android build tools verified the debug signing certificate, com.harpoc.app.uievaluation package, arm64-v8a ABI, and disabled backup. Production signing and native vault security remain unverified.
- TypeScript and all asset validators passed (126 placeholder, 126 alternate, 124 premium definitions). Jest passed 40 suites and 287 tests with one Windows symlink skip. New coverage includes walkability to every activity spot, meeting reservations and arrival, interruption by relocation, destination selection and wardrobe labels.
- USB device 2311DRK48G ran Android 16. Across iterations, screenshots confirmed the plaza, overview, keyboard-open filtered search, hold-to-view fictional sample, wardrobe, furnished room and interaction with the books. An overview-to-summon test exposed stale camera translation. After correcting the zoom calculation, the delivered APK centered the summoned resident and accepted a drag to the west bench. Local evidence under .tmp includes before.png, overview-final.png, lookup-final.png, wardrobe.png, summon-fixed.png, drop.png and market-square.mp4.
- On the delivered APK, one cold activity start reported 430 ms via am start -W. Five seconds later, a 12-second unattended plaza sample after resetting [Android gfxinfo](https://developer.android.com/tools/dumpsys) recorded 1,418 UI frames, 36 janky (2.54%), median 5 ms, p90 8 ms, p95 9 ms and p99 11 ms. A subsequent meminfo snapshot reported 287,188 KB total PSS. These are Android window timings and process memory. They do not measure first fully rendered town, actual Skia animation FPS or battery life. Simulation publication is capped at 30 Hz.
- No physical multi-touch, screen-reader, sustained power or new dense-fixture device run was completed. This exercise used no real credentials.

## Engineering review remediation — 2026-12-12

| Check | Result | Scope and limit |
| --- | --- | --- |
| Full Jest | PASS: 39 suites, 283 passed, 1 skipped (284 total) | The Windows symlink fixture was skipped because the environment returned `EPERM`. Asset-pipeline tests cover no-art lifecycle, partial/missing source preservation, and valid prepared-pack reuse. |
| TypeScript | PASS: `npm run typecheck` | Runs `tsc --noEmit`. |
| Asset validation | PASS | 126 `placeholder`, 126 `alternate`, and 93 Premium definitions. Premium outputs remain private and ignored. |
| No-art preparation | PASS: 2 suites, 5 tests | Disposable checkout verifies maintained npm test behavior without private source artwork. |
| Evaluation APK | PASS: `npm run android:evaluation` | Built `android/app/build/outputs/apk/release/app-release.apk` (52,606,588 bytes). `aapt` confirmed evaluation package, label, and `arm64-v8a`; backup is disabled. This is not a production build. |
| Device smoke | PASS: installed, launched, captured | Unlocked phone showed the neighborhood and Find overlay; query `z` returned no residents. Local screenshots are Git-ignored under `.tmp/phase3/evidence/engineering-review/`. Gesture, accessibility, performance, vault security, and production signing checks remain outstanding. |

## Latest Phase 2 integration verification

The test engineer completed these checks after the P2-M15 wall-candle addition on 2026-12-12.

| Check | Result | Scope and limit |
| --- | --- | --- |
| Focused interaction, scene, appearance, and environment-animation coverage | PASS: 11 suites, 60 tests | Includes Phase 2 hitbox, scene navigation, preview-key, frame timing, off-screen visibility, AppState/reduced-motion policies, and map/culling coverage. These focused tests overlap the full run; native behavior remains unverified. |
| Full Jest | PASS: 35 suites, 248 passed, 1 skipped (249 total) | The skipped case is the Windows symlink fixture, which returned `EPERM`; no other test was skipped. |
| TypeScript | PASS: `npm run typecheck` | Runs `tsc --noEmit`. |
| Development asset validation | PASS: `npm run validate:assets` | Checks 126 assets in each of `placeholder` and `alternate`; does not decode image contents or establish native rendering. |
| Premium asset validation | PASS: `npm run validate:premium-assets` | Checks 93 definitions, 92 unique source PNGs/output aliases, and the source/output hash manifest against the local private source tree. |
| Placeholder Android JavaScript/Hermes export | PASS: `npm run export:android:placeholder -- --output-dir=.tmp/phase2/export-placeholder` | 2,015 modules, 86 assets; 88 files totaling 4,739,355 bytes. Hermes bundle: 4,702,689 bytes, SHA-256 `038C05D534061838D33F5D016CC2357E2CFCE0E3436C492BE4336043EB043AB5`. |
| Premium Android JavaScript/Hermes export | PASS: `npm run export:android:premium -- --output-dir=.tmp/phase2/export-premium-final` | 2,107 modules, 178 assets; 180 files totaling 5,048,548 bytes. Hermes bundle: 4,801,875 bytes, SHA-256 `23E52415FB394EA15523715518771832084C99BEB4EB6E0400DF9409531C3845`. Independent SHA-256 matching found all 92 selected PNGs in Premium and none in Placeholder; the candle PNG hash appears exactly once in Premium. |

The final premium export restored the generated premium state, and the post-export premium validation passed. These exports verify Metro/JavaScript bundling and selected file inclusion only. They do not verify an APK, native build, on-device visual behavior, performance, or vault security. If source changes land after this report, rerun the relevant checks and update the sizes/counts.

## Focused Jest evidence

| Scope | Result | Notes |
| --- | --- | --- |
| Tiled map loader (0002) | PASS: 1 suite, 12 tests | Multiple tilesets, GID flags, empty cells, object metadata/order, and invalid or unsupported input. |
| Camera geometry (0003) | PASS: 1 suite, 11 tests | Coordinate conversion, focal zoom, clamping, map edges/origins, and small-map centering. Geometry was exercised again in later M2 tests. |
| M2 renderer composition (0014) | PASS: 2 suites, 14 tests | Draw-plan ordering/culling, decoration placement with a non-default body anchor, all Tiled flip mappings, and transformed-tile batching. |
| M2 projection and focus (0015) | PASS: 2 suites, 13 tests | Renderer data allowlist and camera focus/clamping behavior. Native gesture arbitration remains unverified. |
| M3 navigation grid (0005) | PASS: 1 suite, 8 tests | Walkability, route finding, obstacles, bounds, and deterministic paths. |
| M3 simulation core (0006) | PASS: 1 suite, 8 tests | Deterministic state transitions, movement, idle behavior, and bounded pathfinding work. |
| M3 community integration (0007) | PASS: 3 suites, 21 tests | Spawn parsing/seeding, simulation, and navigation; this run includes earlier M3 behavior. |
| M4 animation playback/placeholders (0008) | PASS: 3 suites, 45 tests | Directional idle/walk selection, timing/fallbacks, layer synchronization metadata, manifests, and texture mapping. |
| M4 animation renderer integration (0009) | PASS: 5 suites, 66 tests | Animation resolver, sheet readiness/fallback, registries, manifest validation, and texture mapping. |
| M4 resident interaction model (0010) | PASS: 1 suite, 10 tests | Manifest hit bounds, camera inverse, selection, drag offset, valid snap, cancellation, and invalid-drop recovery. |
| M4 gesture integration (0011) | PASS: 2 suites, 15 tests | Pointer ownership/sticky pinch and simulation relocation invariants. Integrated review also confirmed the M4-D worklet leaf-helper ordering fix; device behavior remains unverified. |
| M5 appearance model/resolver (0012) | PASS: 1 suite, 9 tests | Both providers, valid composition, compatibility/palette resolution, and safe fallback. |
| M5-B customization and appearance integration (0013) | PASS: 9 suites, 72 tests | Editor option compatibility, per-Resident in-memory state, manifest/texture access, projection, and appearance animation behavior after compatibility remediation. |
| M15 asset validation CLI (0016) | PASS: 1 suite, 6 passed, 1 skipped | The symlink case was skipped because Windows returned `EPERM` when creating a symlink. The CLI command itself passed for both checked-in packs. |
| M9-A/B fictional search and plaza selection (0017–0018) | PASS: 2 suites, 12 tests | Display-label-only search, stable ranking, excluded metadata, map-derived plaza candidates, occupancy, and unavailable cases. |
| M9-C screen integration (0019) | PASS: 5 suites, 35 tests | Focused handoff coverage for fictional search/summoning integration and related simulation/camera behavior. No React Native screen component harness was available. |
| M5-C and M2-D active texture retention/map texture loading (0020–0021) | PASS: 2 suites, 11 tests | Active texture retention beyond the 16-entry reuse LRU, map asset requests/fallback aliases, deduplication, and pruning. |
| M9-E atomic summon command (0022) | PASS: 10 suites, 70 tests | Focused integration covering renderer-time plaza selection against current simulation state and command behavior. |
| M9-F command lifecycle (0023) | PASS: 11 suites, 76 tests | Matching/stale acknowledgements, cleared prop state, remount safety, exact focus result, and zero-sized viewport deferral. |
| M9-G pending summon/late drag guard (0024) | PASS: 4 suites, 37 tests | Late position command rejection, drag cleanup, search eligibility while dragging, and matching summon acknowledgement. |

## Earlier Phase 1 integration checks

| Check | Result | Scope and limit |
| --- | --- | --- |
| Full Jest | PASS: `npm test -- --runInBand` | **27 suites, 217 passed, 1 skipped**. The skipped Windows symlink case returned `EPERM`; the focused runs above overlap and are not additive. Jest emitted Node's `DEP0190` warning for `shell:true`. |
| TypeScript | PASS: `npm run typecheck` | Strict TypeScript check after issue 0024. |
| Asset validation | PASS: `npm run validate:assets` | Checked 126 assets in each of `placeholder` and `alternate`, including manifest-declared texture paths. It does not decode images or establish native rendering behavior. Node emitted a `MODULE_TYPELESS_PACKAGE_JSON` warning. |
| Android JavaScript/Hermes export | PASS: `npx expo export --platform android --output-dir .tmp/android-export-final-0024` | **2,005 modules, 86 packaged assets; Hermes file 4,622,594 bytes (4.408 MiB)**. This is a JavaScript/Hermes export, not an APK or native build. Expo warned that `NO_COLOR` was ignored because `FORCE_COLOR` was set. |

## Not verified

- No Android APK or iOS application build was produced. No Android/iOS device launch, native Skia rendering, native gesture arbitration, screen-reader behavior, or full app lifecycle was verified. Device validation of the customization editor and fictional search overlay remains pending.
- SQLCipher has not been confirmed in a native binary. Protected key access, cryptography, biometrics, vault encryption, authentication, and credential persistence are unverified and disabled.
- No database, migration, backup/restore, credential, family/SSO, or media-import flow has been implemented or tested. M9 search tests cover fictional display labels only; authorized account search/opening and credential retrieval are absent. The package has neither React Native Testing Library nor `react-test-renderer`; Modal, touch, and screen-reader behavior for the editor and search overlay were not directly component-tested and remain source/device-unverified.
- No device performance measurements were collected. The 10, 50, 200, and 1,000 resident scenarios and proposed frame/search targets remain unmeasured.
- Native animation smoothness, cache pressure, touch ergonomics, and visual behavior of the current placeholder packs have not been measured on a device.

## Dependency audit and environment

The recorded `npm audit` result reports three moderate advisories through `expo -> @expo/fingerprint -> minimatch@10.2.6`. The suggested Expo SDK 52 downgrade conflicts with the selected SDK 58 baseline. No compatible safe remediation has been verified. Distribution still needs dependency and license-notice review.

The inspected environment did not provide Java, Android SDK, ADB, EAS CLI, or iOS build tools. Expo commands required workspace-local temporary/settings paths in some runs. The normal sandbox could not resolve `registry.npmjs.org`; dependencies were installed through the managed elevated path. See [implementation status](IMPLEMENTATION_STATUS.md) for milestone state and delivery limits.
