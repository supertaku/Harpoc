# M9-G — Reject late drag commands while summoning is pending

Status: ready-for-human

## Scope

Prevent a delayed drag position publication from replacing a pending summon command. `publishResidentPositionCommand` currently writes the pending ref without checking it; if a late `runOnJS` drag completion arrives after summon starts, the summon acknowledgement no longer matches and leaves the search modal locked. Search eligibility also omits active drag state.

Make command start reject a new position command whenever any command is pending. A rejected late drag completion must discard its drag preview and clear `residentDragActive` without changing the pending summon or lifecycle command state. Disable search while a drag is active. Keep summon and drag interactions in the existing fictional in-memory scope.

## Expected behavior

- Starting a position or summon command succeeds only while no command is pending. A rejected position command leaves the current pending identity and renderer props unchanged.
- If a summon is pending, a late drag position publication is rejected; the summon request remains pending and the renderer still receives that summon request.
- The rejected drag completion clears `dragPreviewOnUI`, the React drag preview, and `residentDragActive`, so the world interaction does not remain visually active or pause simulation indefinitely.
- The matching summon acknowledgement still matches after the rejected drag completion, clears the summon request and pending identity, then follows the existing success/unavailable UI behavior.
- `canSearchResidents` and the search button report unavailable while `residentDragActive` is true, even before a position command is published.
- Position-only drag commit and recovery commands remain accepted when no command is pending and continue to use the existing relocation/acknowledgement path.
- Keep service/account labels, account/family IDs, credentials, vault state, and persistence handles out of command lifecycle and renderer request/result data.

## Files

- `src/features/resident-search/residentCommandLifecycle.ts` — add a small production command-start transition that preserves existing state when a command is already pending; expose a pure search-eligibility selector if needed for focused coverage.
- `app/index.tsx` — use the start transition before mutating the pending ref or renderer props; on a rejected drag command clear the shared and React drag preview plus active-drag state; include active dragging in search eligibility.
- `tests/features/resident-search/residentCommandLifecycle.test.ts` — test-engineer-owned race and search-eligibility cases. Add a pure drag-cleanup transition only if needed to make the production behavior testable without rendering the app.
- `docs/TEST_REPORT.md` and `docs/IMPLEMENTATION_STATUS.md` — document-writer updates after verification; preserve the static-only UI/accessibility limit.

Avoid a general command framework or test-only seam. Reuse the existing lifecycle module and keep the new transition focused on the state the app already owns.

## Dependencies and order

- Issues 0019 and 0022 provide the search/drag integration and positionless renderer summon request.
- Issue 0023 provides the tested acknowledgement lifecycle. Complete its implementation, focused tests, typecheck, and tech-lead review before this issue.
- Do not modify `CommunityMapRenderer.tsx`; the race is in app command publication and interaction eligibility.
- M6/M7 remain incomplete. Keep all residents fictional and all state in memory.

## Validation

- Start a summon command, then attempt to start a late position command. Verify the transition rejects it and preserves the summon pending identity and renderer request state.
- Apply the matching summon acknowledgement after that rejection. Verify it still clears the pending summon and renderer prop state.
- Verify the rejected drag completion clears the transient preview and active-drag state without clearing the pending summon; use a production helper for this transition if needed so it can be tested through its public interface.
- Verify search eligibility is false while dragging and true again when drag state ends and other existing availability conditions pass.
- Verify a position command is accepted and acknowledged normally when no command is pending, including drag commit/recovery cases.
- Run focused lifecycle tests, the integrated Jest suite, `npm run typecheck`, and Android Hermes export through the test-engineer phase. Keep native touch, modal, and screen-reader behavior documented as unverified without a component test harness/device.

## Security and delivery limits

The lifecycle transition may contain only a command kind, request ID, Resident ID, optional position, and drag-only transient state. Do not add account lookup, credentials, persistence, navigation state, logs, or production-readiness claims.

## Tech-lead review

- Clear. The Sol Medium late-drag finding is closed: `startResidentCommand` preserves the existing lifecycle object when any command is pending. `publishResidentPositionCommand` checks that transition before updating the synchronous pending ref or renderer prop state; a rejected late drag clears `dragPreviewOnUI`, the React preview, and `residentDragActive` while retaining the summon request.
- `summonResident` uses the same command-start transition. Matching acknowledgement checks remain keyed by kind, request ID, and Resident ID; the summon acknowledgement after a rejected drag still matches and clears state. Position commit/recovery remains accepted while idle and uses the same position-command path.
- `isResidentSearchAvailable` includes `residentDragActive`, and the app uses it for the search button and open handler. The app’s pending-ref guard and queued pure state transitions are consistent: only accepted starts update both, and acknowledgements clear both only on a match. No new command-state/ref divergence found.
- Lifecycle tests cover the pending-summon/late-position sequence followed by matching summon acknowledgement, position/summon start while idle, drag commit/recovery acknowledgement, and search ineligibility during dragging. The focused tests and typecheck were reported green; this review ran no checks.
- Renderer request/lifecycle state remains limited to Resident ID, request ID, and position. No account, family, credential, vault, or persistence data enters the command path.
- Callback ordering, modal behavior, and drag cleanup were source-reviewed because the repository has no React Native component-test harness. Native gesture timing, touch behavior, and screen-reader announcements remain unverified on a device.

Review outcome: no remaining findings; ready for human validation.
