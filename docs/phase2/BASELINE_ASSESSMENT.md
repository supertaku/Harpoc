# Phase 2 baseline assessment

Assessment date: 2026-12-12 (Asia/Manila)

## Repository and delivery state

- The working directory contains the completed Phase 1 visual prototype and the supplied Phase 2 plan. There is no `.git` metadata in this workspace, so a Git status, tracked-file check, history check, or active-worktree check cannot be produced.
- The native `android/` project is absent. Java, Android SDK/ADB, EAS CLI, and iOS build tools were not found in the inspected environment. The configured app identifiers remain `com.harpoc.app` for Android and iOS.
- The baseline source did not contain a vault, database, persistent Account/Resident relationship, family/SSO model, imported identity images/GIFs, interiors, or premium asset provider. Those absences are recorded in [Phase 1 implementation status](../IMPLEMENTATION_STATUS.md).
- The application has an Expo Router shell, validated placeholder/alternate asset providers, Tiled map loading, Skia rendering, pan/pinch camera, resident simulation and pathfinding, selection and drag/drop, directional placeholder animation, an in-memory Appearance editor, and fictional display-label search/summoning.

## Supplied asset source

`Harpoc Assets/` is present with `modernexteriors-win/`, `moderninteriors-win/`, and `Character Generator 2.0 Setup.exe`. The two packs contain 93,453 files across 494 directories. Original files are treated as immutable. The installer was not opened or executed. `/Harpoc Assets/` and `/assets/generated/premium/` are now ignored by Git; `.tmp/` is already ignored. Since `.git` is absent, the ignore rules cannot be verified against history or tracked files.

## Phase 1 verification baseline

Fresh checks completed before Phase 2 source changes:

- `npm test -- --runInBand`: 27 suites passed; 217 tests passed, 1 skipped. The skip is the Windows symlink case, which returns `EPERM`.
- `npm run typecheck`: passed.
- `npm run validate:assets`: passed for 126 placeholder and 126 alternate manifest entries.
- `npx expo export --platform android --output-dir .tmp/phase2/baseline/android-export`: passed using workspace-local Expo settings and temporary paths; 2,005 modules and 86 assets, with a 4.6 MB Android Hermes bundle. This is not an APK or native build.

The successful export confirms the baseline placeholder mode can bundle. No native runtime or device captures are available. No performance measurements have been collected. The existing baseline tests use fictional data.

## Security and persistence constraints

SQLCipher has not been confirmed in a native binary and protected key access is unverified. Real credential persistence remains disabled. Phase 2 work must keep the renderer and simulation limited to display-safe IDs, appearances, positions, and scene IDs. Any unavailable vault, Account, Credential, Family, SSO, user-media, or backup flows are not treated as regression passes or implemented with real data as part of visual work.

## Execution constraints

- Parent runtime is GPT-6 rather than the requested GPT-6 Luna; the parent assignment cannot be switched mid-task. GPT-6 Luna Max is available for implementation subagents and GPT-6.2 Sol High is available for the requested final independent review.
- The official Matt Pocock skills plugin is present in the local v1.3.2 cache, including `setup-matt-pocock-skills`, `implement-spec`, `to-tickets`, `improve-codebase-architecture`, and `handoff`. The setup skill's repository configuration was already present in `AGENTS.md` and `docs/agents/`, so no setup files needed to be rewritten. The Codex CLI's remote plugin listing could not reach its catalog in this environment.
- Product-page/license ambiguity for distributing a dynamic premium character catalog must be resolved before public distribution. The Phase 2 report will distinguish local integration from production readiness.
