# M9-C — Integrate accessible fictional search and summoning

Status: ready-for-human

## Scope

Wire issues 0017 and 0018 into the community screen using the existing fictional Residents, renderer position-command interface, and bounded camera focus. This is a safe prototype slice only. Do not implement account opening or credential retrieval while M6/M7 remain incomplete, and do not claim full M9 completion.

## Expected behavior

- Add a reachable accessible search overlay with a labeled search input, ranked results, and empty/no-results states.
- Each result shows enough display-safe information to distinguish duplicate services (`serviceName` and `accountLabel`). Expose a screen-reader-friendly action label and result selection state where appropriate.
- A result resolves only to an existing `DEMO_RESIDENTS` ID. Submit a positionless summon request; the renderer uses issue 0018 to choose an available valid tile in the map's named `Central plaza` zone from its current simulation state when applying the request.
- Reuse the renderer's `relocateResident` behavior to cancel the route and move that Resident in place; never append a Resident or pass service/account metadata to the renderer or simulation. Explicit position commands remain for drag/drop commit and recovery.
- After the renderer acknowledges the applied command, select/highlight the Resident and focus its applied position using the existing camera centering, animation, and world-bounds clamping.
- Repeating the action for the same ID relocates the same Resident and leaves the simulation Resident count and identity set unchanged. A matching acknowledgement clears its command state so remount cannot replay it; stale acknowledgements cannot clear a newer request.
- If no plaza tile is available, announce/show a concise unavailable state and leave the Resident and camera unchanged. Retain a successful focus result while the viewport is zero-sized and focus the acknowledged position once the viewport is usable.
- Keep all state in memory. Do not add password/account-opening controls, navigation parameters, logs, telemetry, persistent indexes, or real-data entry.

## Files

- `app/index.tsx` — accessible overlay, query state, existing-Resident resolution, position command, acknowledgement and camera focus wiring.
- `tests/features/resident-search/searchAndSummonIntegration.test.ts` — test-engineer owned only if a pure app orchestration seam is required for meaningful result-to-command/focus coverage; avoid adding test-only abstractions.
- Existing tests for `relocateResident` and `centerOnWorldPoint`/camera clamping may be extended only if needed to cover repeated relocation and bounded focus through this flow.

The later correction in issue 0022 adds the renderer-owned summon request/result interface because the earlier app-selected position could become occupied before application. Issues 0023–0024 own the command lifecycle and drag race protections. Those corrections preserve explicit drag/drop position commands and keep the request data display-safe.

## Dependencies and order

- 0017 M9-A fictional-safe search.
- 0018 M9-B named plaza available-position selection.
- Implement only after both are available; their pure modules may be developed independently.
- M6/M7 remain blocked/not started; this issue must not cross their credential gate.

## Validation

- Verify the accessible UI displays ranked results with service and account labels and presents blank/no-match states.
- Verify selecting a result issues a position command for the matched existing ID and never creates a new Resident.
- Verify repeated summon commands preserve one state entry per Resident ID and cancel the current route through the existing relocation function.
- Verify the applied position is the one used for camera focus; centered targets are bounded at each map edge, and unavailable targets do not move the camera.
- Verify service labels/account labels stay in app presentation and no account ID, family ID, credential, or vault value reaches simulation, renderer props, navigation, or logs.
- Run focused search/summon and camera/simulation tests, `npm run typecheck`, and the appropriate repository verification through test-engineer handoff. Native screen-reader and touch behavior remain unverified without a development build/device.

## Limitations

This provides search and summoning only over fictional in-memory Resident display labels. It does not search authorized vault account metadata, open an Account, retrieve a Credential, or satisfy M9 acceptance criteria for real accounts. Authorized account search/opening and credential retrieval remain gated on M6/M7. Modal, touch, and screen-reader behavior is source-reviewed only; there is no React Native component-test harness or native device validation.

## Verification evidence

- Issue 0019 focused handoff: 5 suites, 35 tests passed. This coverage overlaps with the later lifecycle and renderer runs; counts are not additive.
- Final integrated `npm test -- --runInBand`: 27 suites, 217 tests passed, 1 skipped. The Windows symlink test was skipped after `EPERM` prevented symlink creation.
- `npm run typecheck` passed; `npm run validate:assets` passed for 126 assets in each development pack.
- `npx expo export --platform android --output-dir .tmp/android-export-final-0024` passed with 2,005 modules, 86 assets, and a 4,622,594-byte (4.408 MiB) Hermes file. This is a JavaScript/Hermes export, not an APK or native build.
- Jest emitted Node's `DEP0190` warning for `shell:true`; asset validation emitted `MODULE_TYPELESS_PACKAGE_JSON`; Expo warned that `NO_COLOR` was ignored because `FORCE_COLOR` was set.

## Corrections and review

- Issue 0022 corrected the stale-position race: the app now submits a positionless request and the renderer chooses/applies a plaza position synchronously from current simulation state, reporting the exact applied position or unavailable.
- Issue 0023 added tested acknowledgement lifecycle state. Matching acknowledgements clear pending renderer props, stale/mismatched acknowledgements preserve newer requests, and successful focus is deferred until viewport dimensions are positive.
- Issue 0024 prevents a late drag publication from replacing a pending summon; rejected drag completion clears drag preview/active state, and search is unavailable during active dragging.
- Focused test counts for 0022, 0023, and 0024 were 10 suites/70 tests, 11 suites/76 tests, and 4 suites/37 tests respectively. These runs overlap.
- Tech-lead review and the final GPT-6.2 Sol High review after issue 0024 found no remaining code defects. UI modal, touch, and screen-reader interaction remains source/device-unverified. The implementation parent runtime was GPT-6, while the master plan specified GPT-6 Luna.

Review outcome: implementation and available verification are complete for this fictional prototype slice; `ready-for-human`. This does not mark full M9 complete or establish native/security/production readiness.
