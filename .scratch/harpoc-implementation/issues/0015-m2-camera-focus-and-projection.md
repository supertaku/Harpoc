# M2-C2 — Project residents safely and wire camera focus

Status: ready-for-human

## Expected behavior

Adapt app-level fictional `ResidentDisplayData` into the minimal `ResidentRenderData` from 0014 before calling the renderer. Pass only stable ID, appearance ID, world position, one explicit display-ready badge label, and the optional focused interaction effect. Do not forward account ID, family ID, or other unused service fields. Keep all sample labels and effects fictional; do not add credential or vault data.

Provide a reachable demo focus action for a resident. It must compute the camera target from that resident's world position with the existing `centerOnWorldPoint` and bounds clamping, then smoothly animate to the bounded target. Preserve existing screen/map transform and focal-point-preserving pinch behavior. Remove the unused `zoomAtPointOnUI` helper; keep the active pinch path bounded and focal-point stable.

Pan and pinch currently update the same camera shared value simultaneously. No native reproduction establishes a defect. Add a conservative worklet safeguard so the pan callback ignores updates whenever `numberOfPointers > 1`; this prevents multi-pointer pan deltas from competing with pinch updates without claiming an observed runtime bug. Keep one-finger pan and two-finger pinch available.

## Files

- `app/index.tsx` — project the fictional resident data, expose demo focus actions, animate bounded centering, remove the unused zoom helper, and guard multi-pointer pan updates.
- `src/engine/renderer/residentProjection.ts` — new pure adapter returning only the 0014 renderer contract.
- `tests/renderer/residentProjection.test.ts` — test-engineer owned; new focused projection tests.

Do not edit `CommunityMapRenderer.tsx` or `src/contracts/resident-rendering.ts`; those belong to 0014.

## Dependencies

- 0003 camera geometry.
- 0014 renderer contract and output.
- Existing camera geometry already covers center/bounds math; no changes to pure camera math are required unless a focused target helper proves necessary.

## Validation

Test-engineer scenarios:

- Projection retains only the renderer allowlist and maps the explicit fictional badge label/effect; account ID, family ID, and raw service metadata fields are absent from the result. The one ready-to-display badge label is the only identity text passed through.
- Focus targets the requested resident, stays within world bounds at all four edges, and centers small worlds correctly.
- Focus starts an interruptible Reanimated timing transition while direct pan/pinch remain responsive and bounded.
- Pan does not write camera changes for multi-pointer updates; one-pointer pan and focal-preserving pinch remain available.
- `npm run typecheck` and Android Hermes export pass.
- Once a native development build/device exists, manually verify smooth focus at map center and edges and two-finger pinch plus focal translation on both supported platforms. This device check is a runtime validation item, not evidence of a current bug.

## References

- Master Implementation Plan §9.4.
- Installed Gesture Handler `~3.3.0` exposes `numberOfPointers` on gesture events; its [Pan documentation](https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/pan-gesture/) documents the pointer-count event and notes that `maxPointers` only fails recognition before activation, so it is not sufficient as the only safeguard for an already-active pan.
- Reanimated's [withTiming documentation](https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/) describes timed shared-value transitions.

## Implementation handoff

- Added `projectResidentForRenderer` in `src/engine/renderer/residentProjection.ts`. It returns only `id`, `appearanceId`, `position`, the fictional service-name `badgeLabel`, and an optional focused effect.
- The app now adapts `DEMO_RESIDENTS` before calling the renderer. Account IDs, family IDs, account labels, and directions are not forwarded.
- Added accessible buttons for each fictional resident. Focusing one computes `centerOnWorldPoint`, clamps the target to the map, and animates its translation with interruptible Reanimated `withTiming` values.
- Pan ignores events with more than one pointer. Pan and pinch cancel a focus animation and keep the animated translation in sync; pinch retains the existing focal-point transform.
- Removed the unused `zoomAtPointOnUI` helper.
- Developer did not run tests, typecheck, or Android export. Test-engineer owns focused projection/focus checks; native gesture and accessibility behavior still require a development build/device.

## Test-engineer evidence

- Added `tests/renderer/residentProjection.test.ts`. The public projection tests verify the exact renderer allowlist, the explicit fictional badge label, omission of account/family/service metadata and direction, and the optional focused effect.
- `npm test -- --runInBand tests/renderer/residentProjection.test.ts tests/camera/geometry.test.ts`: **2 suites, 13 tests passed**. The existing geometry suite covers focus centering, each camera edge, and small-world centering.
- `npm run typecheck`: passed.
- `npx expo export --platform android --output-dir .tmp/android-export-m2c2`: passed with 1,932 modules and an Android Hermes bundle at `.tmp/android-export-m2c2/_expo/static/js/android/entry-202b31ce82a89a54f25bf9eb4cc3460e.hbc` (**4.5 MB**). The shell redirected Expo's settings and temporary files to workspace `.tmp` paths because the default host temp/settings paths are not writable in this environment.
- Source review confirms focus buttons are accessible and call `centerOnWorldPoint` followed by `clampCamera`; the bounded translation animates with `withTiming` and pan/pinch cancel it. Pan ignores events with more than one pointer. Pinch derives the world point from its starting focal point, applies the current focal point at the bounded zoom, then clamps camera translation. The obsolete `zoomAtPointOnUI` helper is absent.
- The focus/gesture worklet wiring has no extracted pure integration seam, so its animated transition and simultaneous native gesture behavior were reviewed in source but not exercised by Jest. Native gesture arbitration, touch ergonomics, and screen-reader behavior still require Android/iOS device validation.

## Tech-lead review

- No blocking findings. The renderer projection returns exactly the display allowlist and forwards no account, family, account-label, or direction metadata. All sample resident data remains fictional.
- Focus resolves the requested fictional resident, uses its world position with `centerOnWorldPoint`, clamps to map bounds, and animates both translation axes with a 350 ms `withTiming`. Focus, pan, and pinch cancel an active focus animation before taking control.
- Pan ignores `numberOfPointers > 1` before writing camera state. Pinch derives the starting world point from its initial focal point, preserves it under the current focal point at bounded zoom, and clamps the result. The unused helper is absent. Accessible `Pressable` focus controls expose labels and selected state.
- Focused tests verify the projection allowlist/effect and existing camera geometry for centering, all edges, and small-world centering. The UI/worklet wiring itself has no extracted test seam, so animation interruption, simultaneous gesture arbitration, touch behavior, and screen-reader operation remain device-validation items. The implementation does not claim those behaviors were runtime-verified.
- I inspected source and recorded test/build evidence only; I made no production changes and ran no checks during review.

Status: ready-for-human
