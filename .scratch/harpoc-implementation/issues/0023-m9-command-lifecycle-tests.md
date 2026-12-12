# M9-F — Make Resident command acknowledgement state testable

Status: ready-for-human

## Scope

Close the command-lifecycle verification gap found in issue 0022. Add a small production state-transition helper used by `app/index.tsx` so matching acknowledgements clear the corresponding explicit position command or summon request, while stale acknowledgements preserve newer pending state. Add a production viewport-focus readiness selector if needed to test deferred focus without rendering the React Native screen.

Keep the feature fictional-only. Renderer requests and helper state may contain only Resident IDs, request IDs, position commands, summon requests, and focus positions. UI modal and screen-reader behavior remains static-only because the repository has no React Native component-test harness.

## Expected behavior

- Match an acknowledgement only when command kind, request ID, and Resident ID all match the pending request.
- A matching position acknowledgement clears the pending state and position-command prop to `null`; drag/drop commit and recovery commands use this same path.
- A matching summon acknowledgement clears the pending state and summon-request prop to `null`, for both successful and unavailable results. A successful result retains the acknowledged position for focus; an unavailable result does not schedule focus.
- A stale acknowledgement, wrong command kind, wrong request ID, or wrong Resident ID leaves the newer command state unchanged.
- After a matching acknowledgement, app state no longer supplies a replayable renderer command, including after a renderer remount.
- If a successful focus result arrives while the viewport has zero width or height, retain it; when the viewport becomes usable, focus that acknowledged position and consume the deferred request.
- Keep React Native modal, touch, and screen-reader behavior documented as static-only unless a component-testing dependency is separately introduced for a demonstrated need.

## Files

- `src/features/resident-search/residentCommandLifecycle.ts` — new small production state transition and, if needed, viewport-focus readiness selector.
- `app/index.tsx` — use the helper for acknowledgement state and deferred focus readiness.
- `tests/features/resident-search/residentCommandLifecycle.test.ts` — test-engineer-owned public behavior tests for command state and viewport readiness.
- `docs/TEST_REPORT.md` and `docs/IMPLEMENTATION_STATUS.md` — document-writer updates after verification; identify app UI behavior as static-only.

Avoid test-only abstractions. Keep the helper focused on the actual app command state transition; do not add a general command framework.

## Dependencies and order

- Issue 0022 atomic summon application and the 0019 search/summon integration.
- Complete the tech-lead review and verification for 0022 before implementing 0023.
- M6/M7 remain incomplete. Do not add account or credential behavior.

## Validation

- Verify matching position and summon acknowledgements clear pending state and the corresponding renderer prop state to `null`.
- Verify stale, wrong-kind, wrong-request-ID, and wrong-Resident-ID acknowledgements preserve the newer command and its prop state.
- Verify a cleared command cannot replay after remount, and explicit drag/drop commit and recovery commands clear after their matching acknowledgements.
- Verify unavailable summon results do not schedule focus; successful results preserve the exact acknowledged position.
- Verify zero-width or zero-height viewports retain deferred focus, and a usable viewport makes that focus ready to consume.
- Run focused helper tests, the integrated Jest suite, `npm run typecheck`, and Android Hermes export through the test-engineer phase. Do not claim component-level or device accessibility validation.

## Security and delivery limits

Keep service names, account labels and IDs, family IDs, credentials, vault state, and persistence handles outside command-lifecycle state and renderer request/result values. No database, account lookup, credentials, persistence, native build, or production readiness is part of this issue.

## Tech-lead review

- Clear. The production helper is used by `app/index.tsx` for pending command state and viewport focus readiness. It matches acknowledgements by kind, request ID, and Resident ID; mismatches preserve the current state by identity, while a match clears the pending identity and corresponding renderer prop to `null`.
- The app updates the synchronous pending ref and React state in the same acknowledgement callbacks. Its renderer props derive from the lifecycle state, so a cleared command cannot be replayed after remount. Drag/drop commit and recovery continue through the position-command path. Summon success focuses the exact acknowledged position; unavailable results leave the camera unchanged and show/announce the message. A focus request is retained at zero width/height and consumed once both dimensions are positive.
- Tests cover the command and focus selector behaviors listed in the issue. The test-engineer reported the focused 76-test run and typecheck green. UI modal and screen-reader behavior remains source-reviewed only; no component-level or device validation is claimed.
- Security review found only Resident ID, request ID, and position values in lifecycle state and renderer commands. No finding remains.

Review outcome: no blocking findings; ready for human validation.
