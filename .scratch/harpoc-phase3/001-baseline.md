# Establish the Android evaluation baseline

Status: ready-for-human

P3-M0 is complete. The Phase 1/2 audit, private evaluation build profile, Android toolchain, isolated release APK and first physical-device evidence are recorded below. GPT-6.3 Astra completed a partial independent Round 0 review. The review report is `docs/phase3/BASELINE_EVALUATION.md`; evidence-linked issues are in `docs/phase3/UI_UX_FINDINGS.md`. Broader P3-M2 journeys remain unavailable where the prototype has no corresponding feature.

## Evaluation configuration

`app.config.js` accepts `HARPOC_BUILD_PROFILE=evaluation`, which uses `com.harpoc.app.uievaluation`, the `Harpoc Evaluation` label, an evaluation-only URI scheme and `android.allowBackup=false`. Production configuration stays unchanged. `npm run android:evaluation` validates the profile and native project identity, validates the private Premium asset selection, and produces a standalone release APK. It does not install the APK or prebuild over a mismatched existing native project.

The Windows build needed a short CMake staging path and Gradle cache path. The build script temporarily maps a free drive to this workspace, places native staging in `.tmp/p4`, points Gradle at `.tmp/g`, sets the CMake object path limit to 240, links `libc++_shared`, restricts the ABI to the authorized phone's `arm64-v8a`, and uses one Gradle worker. It removes the drive mapping after the build. `node --check scripts/evaluation/build-android.mjs` passes.

## Build and device evidence

- APK: `android/app/build/outputs/apk/release/app-release.apk`, 52,598,168 bytes; release build completed in 6m46s on 2026-12-12.
- `aapt` reports package `com.harpoc.app.uievaluation`; decoded manifest reports `android:allowBackup=false`.
- APK installed and launched on the authorized physical phone. The earlier install prompt was approved by the user. This adds a separate app identity and does not replace the production app.
- Device: Xiaomi 2311DRK48G, Android 16/API 36, `arm64-v8a`, 1220 x 2712 pixels, logical density 480 dpi, reported modes 30/60/90/120 Hz.
- The first native run exposed a baseline crash from `Skia.Font(undefined, 7)` in `CommunityMapRenderer`. It now resolves the System typeface explicitly; `npm run typecheck` passed after that fix. The device app launches and renders.
- The release export bundled 2,107 JS modules and 204 assets. The Premium asset validator reports 93 definitions; Premium source assets remain local and excluded from Git.

## Captured baseline

Private, ignored device captures are in `.tmp/phase3/evidence/baseline/`:

- `first-launch.png` — community landing screen.
- `search.png` — search modal before query.
- `search-results.png` — synthetic “Example” matching three demo entries.
- `search-no-results.png` — synthetic “NoSuchAccount” query and its empty-state text.
- `shared-home.png` — shared-home scene with Example Mail selected.

The running demo contains three fictional in-memory entries. It has no real credentials, account CRUD, vault/authentication, families, SSO, custom image/GIF flow, or device-verified password dialogue. Those states and journeys are therefore not part of the observed baseline. The capture set does not establish pinch gestures, motion smoothness, or performance.

GPT-6.3 Astra was available as model `gpt-6.3-astra` with persistent reasoning, so no package installation was needed for the independent review. Astra directly inspected all five captures and returned a partial, unscoreable-overall Round 0 review. No implementation changes were made before capturing this baseline.
