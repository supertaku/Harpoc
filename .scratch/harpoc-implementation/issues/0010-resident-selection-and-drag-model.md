# M4-C — Resident selection and drag rules

Status: ready-for-human

## Expected behavior

Implement pure resident hit-testing, selection, and drag state using the camera inverse transform and manifest-derived resident bounds. A drag starts only on a resident. On release, move the resident to a valid walkable tile center; if the target is outside the map or blocked, restore its starting position. Keep the selected resident ID separate from simulation and credential data. Camera pan remains the fallback for pointer gestures that do not start on a resident.

## Files

- `src/engine/interaction/residentInteraction.ts`
- Focused tests are owned by the test-engineer phase under `tests/interaction/`.

## Dependencies

- M2-B camera geometry and M3-A navigation grid.
- M3-C resident positions.
- No UI gesture integration in this issue.

## Validation

- Verify hit/miss, nearest overlapping resident tie-break, camera-transformed coordinates, valid drops, blocked drops, out-of-bounds recovery, and selection stability.
- `npm run typecheck` passes.

## Handoff

Implementer owns the pure interaction module only and does not run tests. Test-engineer writes/runs focused tests; tech-lead reviews the behavior before M4-D UI integration.

## Test-engineer handoff

Added public-interface coverage in `tests/interaction/residentInteraction.test.ts` for manifest-derived bounds, camera-inverse hit testing, nearest-anchor overlap tie-breaking, starting and moving a drag, valid tile-center commits, blocked and out-of-grid recovery, cancellation, selection retention, and invalid camera/pointer input.

Focused Jest passed: `npm test -- --runInBand tests/interaction/residentInteraction.test.ts` — 1 suite, 10 tests. `npm run typecheck` reports only the concurrent M2 integration error in `app/index.tsx:244`: `ResidentDisplayData` does not yet supply `badgeLabel` required by `ResidentRenderData`. No diagnostics were reported in the interaction module or test after importing Jest's typed globals. Tech-lead review passed with no blockers.

## Tech-lead review

Reviewed the pure interaction module and focused tests against issue 0010. No blocking or confirmed correctness findings. Camera inversion, deterministic nearest-anchor selection, anchor-relative manifest bounds, drag offset preservation, valid tile-center snapping, invalid-drop recovery, cancellation, and selection stability are covered. The interaction state remains separate from simulation and contains no account, credential, or vault fields. The no-hit path preserves the input state, allowing the M4-D gesture layer to route the pointer to camera pan; that integration remains out of scope here.

Review note for M4-D: prefer the full visible frame as the tap target unless the body's manifest `collisionBounds` are intentionally suitable for selection; the current helper uses explicit collision bounds when present. This is a follow-up choice, not a confirmed defect under issue 0010.

The standards/spec review found no documented-rule breach, missing requirement, or scope creep. A possible small interface-clarity improvement is to make the no-hit result explicit, but callers can already use `hitTestResident` or the unchanged-state result. M4-D UI integration remains next; issue status stays `ready-for-human`.
