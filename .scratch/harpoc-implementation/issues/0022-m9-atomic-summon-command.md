# M9-E — Choose and apply plaza summon positions atomically

Status: ready-for-human

## Scope

Make a summon request for an existing fictional Resident resolve its destination inside `CommunityMapRenderer` from the renderer's current simulation state, at the same point where the position is applied. Report the applied position or an unavailable result to the UI. Keep the existing pure `chooseSummonPosition()` and `relocateResident()` behavior where possible; do not create Residents or pass account/display metadata into the renderer.

This is a correction to the M9-C demo integration in issue 0019. Search remains limited to the existing fictional in-memory Residents and display-safe labels. It does not implement account lookup, credential access, persistence, or full M9.

## Current behavior and defect

- `app/index.tsx:229–234` stores position snapshots published by the renderer at up to 30 Hz in `residentPositionsRef`.
- `summonResident()` selects a plaza tile using that published snapshot (`app/index.tsx:370–391`) and sends a fixed `{ id, position }` command.
- `CommunityMapRenderer` applies the command later to `simulationState.current` (`src/engine/renderer/CommunityMapRenderer.tsx:733–747`). Between the last published snapshot and command application, another simulated Resident may move onto the chosen tile. The command then relocates the target onto an occupied cell.
- After acknowledgement, the app clears `pendingPositionCommandRef` but leaves `residentPositionCommand` state set. If the renderer remounts and its local `lastAppliedPositionCommand` ref resets, the still-present command can be applied again.

## Expected behavior

- The app submits a positionless summon request for an existing `ResidentId` with a stable command/request identifier; it does not choose a plaza coordinate from the published snapshot.
- At request application, the renderer reads `simulationState.current`, verifies the target Resident exists, and calls `chooseSummonPosition(map, simulation.context.navigationGrid, targetId, currentResidents.map(({ id, position }) => ({ id, position })))` synchronously before any later simulation tick can interleave.
- If a destination is available, the renderer relocates only the existing target ID, publishes the resulting position state, and acknowledges the request with that exact applied position. The UI focuses the returned position after a successful acknowledgement.
- If no destination is available or the target ID is absent from simulation state, the renderer does not change simulation state and acknowledges `position: null`. The UI clears pending state, keeps the search overlay open, shows/announces the unavailable result, and leaves the camera unchanged.
- The target Resident remains the same simulation entry; no Resident is appended, removed, or copied. The target's current tile is excluded from occupancy and can be reused on a repeat summon when it is the closest available tile.
- Clear matching acknowledged summon requests and existing explicit position commands from app state. A stale or duplicate acknowledgement must not clear a newer command. Once acknowledged, renderer remounts and asset-pack changes must not replay the command.
- Keep explicit position commands for drag/drop commit and recovery. Do not add service name, account label/ID, family ID, credential, vault state, or persistence data to the new renderer request or result.

## Files and phase ownership

- Developer owns `app/index.tsx` and `src/engine/renderer/CommunityMapRenderer.tsx`. Preserve the existing drag position-command path while adding a separate positionless summon-request/result shape (or an equally explicit discriminated command interface).
- A narrow pure helper under `src/engine/simulation/` may be added if needed to resolve a request against `ResidentSimulationState` and return `{ state, position }`; use it from the renderer so the race can be tested without Skia. Avoid a test-only abstraction.
- Test-engineer owns focused public-behavior tests under `tests/simulation/`, `tests/renderer/`, or `tests/features/resident-search/` as appropriate. Do not edit tests in the developer phase.
- Tech-lead reviews the integrated behavior; document-writer updates evidence after verification.

## Dependencies and ordering

- Issues 0017 and 0018 provide the fictional-only search projection and pure plaza selector; issue 0019 owns the accessible app integration being corrected here.
- Complete issues 0020 and 0021 first because they also modify `CommunityMapRenderer.tsx`. Do not run renderer developers for 0020, 0021, and 0022 concurrently.
- M6/M7 remain incomplete. Keep this flow strictly fictional and in memory.

## Edge cases

- The target Resident is already in the selected closest plaza cell; reuse that position without creating a duplicate.
- Another Resident moves into a tile that appeared free in the last UI snapshot; use the current simulation position and choose a different free cell or return unavailable.
- Every plaza cell is occupied at request-application time; return unavailable and do not move the target or camera.
- The target ID is absent from simulation state; return unavailable and leave the state unchanged.
- A stale acknowledgement arrives after a newer request exists; ignore it and preserve the newer pending command.
- An acknowledged request's renderer unmounts/remounts or the asset pack changes; the cleared command must not reapply.
- Drag/drop explicit commands and their acknowledgement behavior continue to work and are cleared after matching acknowledgement.
- The world viewport is initially zero-sized or temporarily unavailable; search must not start a renderer-dependent request until the renderer is mounted, and post-ack focus must wait for a usable viewport instead of being discarded.

## Validation

- Add a regression where published UI positions show a plaza cell free but current simulation state places another Resident there. Applying the request must choose a different cell or report unavailable; it must never return the now-occupied cell.
- Verify a successful result reports the same position applied by `relocateResident`, preserves the target ID and simulation resident count, and focuses the acknowledged coordinate.
- Verify an all-occupied/unknown-target request returns unavailable, leaves every simulation position and the camera unchanged, and exposes an accessible unavailable message.
- Verify repeated summon can reuse the target's own tile and never adds a second simulation entry.
- Verify matching acknowledgements clear the app's request/command state; stale acknowledgements do not clear newer requests; remount after acknowledgement receives no replayable command. Verify explicit drag commands are also cleared after their matching acknowledgement.
- Verify search is disabled while the renderer cannot mount because viewport dimensions are zero, and deferred focus runs after the viewport becomes usable.
- Run focused summon, relocation, and command-ack tests, `npm run typecheck`, the integrated Jest suite, and Android Hermes export. Native touch/screen-reader behavior remains unverified without a device.

## Security and domain constraints

- Renderer requests/results contain only a Resident ID, request identity, and optional `Vector2` result.
- Renderer obtains positions only from its own current in-memory simulation state. Keep account labels, service names, account IDs, family IDs, credentials, vault state, and persistence handles out of simulation/renderer commands and logs.
- Do not persist requests or positions. Do not create or summon a new Resident; relocate only an existing fictional Resident.

## Handoff

The developer updates only the command path and renderer integration. The test-engineer verifies race-safe selection, success/unavailable acknowledgement, idempotent command clearing, and preservation of explicit drag commands. After tests and typecheck pass, tech-lead reviews before docs update. This remains an M9 fictional prototype slice, not M9 completion.

## Tech-lead review

- No source-level correctness or secret-data-boundary findings. The renderer resolves the plaza destination from its current simulation state and applies relocation before another simulation callback can interleave. The result returns the exact applied position; an unavailable result leaves the simulation state unchanged. Requests/results contain only Resident ID, request ID, and optional position.
- The app validates acknowledgement kind, request ID, and Resident ID before clearing pending state. Functional state updates clear only the matching command/request. Successful focus uses the acknowledged position and waits for a nonzero viewport; unavailable results leave the overlay and camera in place. The viewport guard prevents opening search while the renderer cannot mount. Explicit drag/drop commands retain their position-only path.
- **Medium — app command lifecycle lacks test coverage.** Current tests cover the pure atomic summon resolver, including a stale published-position regression, but no tests exercise matching versus stale/wrong-kind/wrong-ID app acknowledgements, clearing drag and summon renderer props, preventing replay after renderer remount, or deferred focus across zero-sized viewports. Modal and screen-reader behavior is source-reviewed only because the repository has no React Native component-test harness; native interaction remains unverified without a device. Issue [0023](0023-m9-command-lifecycle-tests.md) owns the production test seam and focused coverage to close this gap.
- Review was static for app and renderer wiring. Focused resolver tests and typecheck were reported green by the test-engineer handoff; this review ran no checks.

Review outcome: implementation behavior is clear at source level; keep `ready-for-agent` until issue 0023 closes the explicit command-lifecycle verification gap.

## Follow-up tech-lead review after issue 0023

- The prior Medium command-lifecycle coverage finding is closed. `residentCommandLifecycle.ts` is a production state transition used by `app/index.tsx`; matching acknowledgement kind, request ID, and Resident ID clears the corresponding command prop and pending identity. A stale or mismatched acknowledgement returns the same state unchanged. Renderer props are read from that state, so an acknowledged command is `null` and cannot be replayed after remount.
- Position-only drag commit/recovery still uses the existing relocation command and now receives a unique request ID and matching acknowledgement clearing. Summon requests remain positionless; the renderer resolves against its current simulation state, emits the exact applied position on success or `null` on unavailable, and the UI closes/focuses or announces unavailability without moving the camera. Focus uses the acknowledged coordinate and remains deferred until both viewport dimensions are positive.
- Request, result, and lifecycle state contain only Resident ID, request ID, and position data. No account, family, credential, vault, or persistence data enters renderer commands or this helper.
- Lifecycle tests cover matching position and summon acknowledgements, stale/wrong-kind/wrong-ID preservation, prop-state clearing, drag commit/recovery clearing, successful/unavailable results, exact focus position, and zero-sized viewport deferral. The test-engineer reported the focused 76-test run and typecheck green. Modal/screen-reader interaction remains source-reviewed only; no component harness or device check was run as part of this review.
- Source review found no remaining blocking or Medium findings. This follow-up review ran no checks.

Review outcome: issue 0023 closes the prior verification gap; status is `ready-for-human`.
