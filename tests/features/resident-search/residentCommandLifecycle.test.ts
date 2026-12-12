import { describe, expect, it } from '@jest/globals';
import type { Vector2 } from '../../../src/contracts/world';
import {
  acknowledgeResidentCommand,
  isResidentSearchAvailable,
  matchesResidentCommand,
  selectResidentFocusReadiness,
  startResidentCommand,
  type ResidentCommandIdentity,
  type ResidentCommandLifecycleState,
  type ResidentFocusRequest,
  type ResidentPositionCommandState,
  type ResidentSummonRequestState,
} from '../../../src/features/resident-search/residentCommandLifecycle';

function positionState(
  requestId: number,
  id: string,
  position: Vector2,
): ResidentCommandLifecycleState {
  const command: ResidentPositionCommandState = { requestId, id, position };
  return {
    pending: { kind: 'position', requestId, id },
    positionCommand: command,
    summonRequest: null,
  };
}

function summonState(requestId: number, id: string): ResidentCommandLifecycleState {
  const request: ResidentSummonRequestState = { requestId, id };
  return {
    pending: { kind: 'summon', requestId, id },
    positionCommand: null,
    summonRequest: request,
  };
}

describe('Resident command lifecycle', () => {
  it('starts position and summon commands while idle without mutating the current state or request', () => {
    const idle: ResidentCommandLifecycleState = {
      pending: null,
      positionCommand: null,
      summonRequest: null,
    };
    const positionCommand: ResidentPositionCommandState = {
      requestId: 11,
      id: 'demo-resident-mail',
      position: { x: 25, y: 15 },
    };
    const positionStart = { kind: 'position', command: positionCommand } as const;

    const startedPosition = startResidentCommand(idle, positionStart);

    expect(startedPosition).toEqual({
      pending: { kind: 'position', requestId: 11, id: 'demo-resident-mail' },
      positionCommand,
      summonRequest: null,
    });
    expect(startedPosition).not.toBe(idle);
    expect(idle).toEqual({ pending: null, positionCommand: null, summonRequest: null });
    expect(positionStart).toEqual({ kind: 'position', command: positionCommand });

    const summonRequest: ResidentSummonRequestState = { requestId: 12, id: 'demo-resident-library' };
    const summonStart = { kind: 'summon', request: summonRequest } as const;
    const startedSummon = startResidentCommand(idle, summonStart);

    expect(startedSummon).toEqual({
      pending: { kind: 'summon', requestId: 12, id: 'demo-resident-library' },
      positionCommand: null,
      summonRequest,
    });
    expect(startedSummon).not.toBe(idle);
    expect(idle).toEqual({ pending: null, positionCommand: null, summonRequest: null });
    expect(summonStart).toEqual({ kind: 'summon', request: summonRequest });
  });

  it('rejects a late drag position command during summoning and still accepts its matching summon acknowledgement', () => {
    const idle: ResidentCommandLifecycleState = {
      pending: null,
      positionCommand: null,
      summonRequest: null,
    };
    const request: ResidentSummonRequestState = { requestId: 71, id: 'demo-resident-mail' };
    const pendingSummon = startResidentCommand(idle, { kind: 'summon', request });
    const lateDragCommand: ResidentPositionCommandState = {
      requestId: 72,
      id: 'demo-resident-library',
      position: { x: 5, y: 5 },
    };
    const afterLateDrag = startResidentCommand(pendingSummon, {
      kind: 'position',
      command: lateDragCommand,
    });

    expect(afterLateDrag).toBe(pendingSummon);
    expect(afterLateDrag.pending).toEqual({ kind: 'summon', requestId: 71, id: 'demo-resident-mail' });
    expect(afterLateDrag.summonRequest).toBe(request);
    expect(afterLateDrag.positionCommand).toBeNull();

    const afterAcknowledgement = acknowledgeResidentCommand(afterLateDrag, {
      kind: 'summon', requestId: request.requestId, id: request.id,
    });

    expect(afterAcknowledgement).toEqual({
      pending: null,
      positionCommand: null,
      summonRequest: null,
    });
  });

  it('blocks search during a drag and restores availability after dragging ends', () => {
    const ready = {
      packReady: true,
      viewport: { width: 400, height: 700 },
      appearanceEditorVisible: false,
      residentDragActive: false,
      summonPending: false,
      commandPending: false,
    } as const;

    expect(isResidentSearchAvailable({ ...ready, residentDragActive: true })).toBe(false);
    expect(isResidentSearchAvailable({ ...ready, residentDragActive: false })).toBe(true);
  });

  it('keeps search unavailable when any other readiness condition blocks it', () => {
    const ready = {
      packReady: true,
      viewport: { width: 400, height: 700 },
      appearanceEditorVisible: false,
      residentDragActive: false,
      summonPending: false,
      commandPending: false,
    } as const;
    const blockedConditions = [
      { ...ready, packReady: false },
      { ...ready, viewport: { width: 0, height: 700 } },
      { ...ready, viewport: { width: 400, height: 0 } },
      { ...ready, appearanceEditorVisible: true },
      { ...ready, summonPending: true },
      { ...ready, commandPending: true },
    ];

    for (const readiness of blockedConditions) {
      expect(isResidentSearchAvailable(readiness)).toBe(false);
    }
  });

  it('clears matching position commands used for drag commit and recovery', () => {
    const commands = [
      { action: 'drag commit', requestId: 21, id: 'demo-resident-mail', position: { x: 25, y: 15 } },
      { action: 'drag recovery', requestId: 22, id: 'demo-resident-library', position: { x: 5, y: 5 } },
    ] as const;

    for (const command of commands) {
      const current = positionState(command.requestId, command.id, command.position);
      const acknowledgement: ResidentCommandIdentity = {
        kind: 'position', requestId: command.requestId, id: command.id,
      };

      expect(matchesResidentCommand(current.pending, acknowledgement)).toBe(true);
      expect(acknowledgeResidentCommand(current, acknowledgement)).toEqual({
        pending: null,
        positionCommand: null,
        summonRequest: null,
      });
    }
  });

  it('clears the matching summon request for both successful and unavailable results', () => {
    const results = [
      { requestId: 31, id: 'demo-resident-mail', position: { x: 25, y: 15 } },
      { requestId: 32, id: 'demo-resident-library', position: null },
    ] as const;

    for (const result of results) {
      const current = summonState(result.requestId, result.id);
      const acknowledgement: ResidentCommandIdentity = {
        kind: 'summon', requestId: result.requestId, id: result.id,
      };

      expect(matchesResidentCommand(current.pending, acknowledgement)).toBe(true);
      expect(acknowledgeResidentCommand(current, acknowledgement)).toEqual({
        pending: null,
        positionCommand: null,
        summonRequest: null,
      });
    }
  });

  it('keeps a newer command and renderer prop unchanged for stale or mismatched acknowledgements', () => {
    const current = summonState(42, 'demo-resident-current');
    const acknowledgements: readonly ResidentCommandIdentity[] = [
      { kind: 'position', requestId: 42, id: 'demo-resident-current' },
      { kind: 'summon', requestId: 41, id: 'demo-resident-current' },
      { kind: 'summon', requestId: 42, id: 'demo-resident-previous' },
    ];

    for (const acknowledgement of acknowledgements) {
      expect(matchesResidentCommand(current.pending, acknowledgement)).toBe(false);
      expect(acknowledgeResidentCommand(current, acknowledgement)).toBe(current);
    }

    expect(current.pending).toEqual({ kind: 'summon', requestId: 42, id: 'demo-resident-current' });
    expect(current.summonRequest).toEqual({ requestId: 42, id: 'demo-resident-current' });
  });

  it('leaves no renderer summon prop or focus request for an unavailable result', () => {
    const result = { requestId: 51, id: 'demo-resident-mail', position: null } as const;
    const acknowledged = acknowledgeResidentCommand(summonState(result.requestId, result.id), {
      kind: 'summon', requestId: result.requestId, id: result.id,
    });
    const focus = selectResidentFocusReadiness(null, { width: 400, height: 700 });

    expect(acknowledged.summonRequest).toBeNull();
    expect(focus).toEqual({ ready: null, pending: null });
  });

  it('preserves the exact successful summon coordinate for camera focus', () => {
    const acknowledgedPosition = { x: 25, y: 15 };
    const focusRequest: ResidentFocusRequest = {
      id: 'demo-resident-mail',
      position: acknowledgedPosition,
    };

    const readiness = selectResidentFocusReadiness(focusRequest, { width: 400, height: 700 });

    expect(readiness).toEqual({ ready: focusRequest, pending: null });
    expect(readiness.ready?.position).toEqual({ x: 25, y: 15 });
  });

  it('retains focus while either viewport dimension is zero, then makes it ready when both are positive', () => {
    const focusRequest: ResidentFocusRequest = {
      id: 'demo-resident-library',
      position: { x: 15, y: 25 },
    };

    const zeroWidth = selectResidentFocusReadiness(focusRequest, { width: 0, height: 700 });
    expect(zeroWidth).toEqual({ ready: null, pending: focusRequest });

    const zeroHeight = selectResidentFocusReadiness(zeroWidth.pending, { width: 400, height: 0 });
    expect(zeroHeight).toEqual({ ready: null, pending: focusRequest });

    const ready = selectResidentFocusReadiness(zeroHeight.pending, { width: 400, height: 700 });
    expect(ready).toEqual({ ready: focusRequest, pending: null });
  });
});
