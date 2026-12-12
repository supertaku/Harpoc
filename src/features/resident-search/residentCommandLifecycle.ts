import type { ResidentId, Vector2 } from '../../contracts/world';
import type { CameraViewport } from '../../contracts/world-map';

export type ResidentCommandKind = 'position' | 'summon';

export interface ResidentCommandIdentity {
  readonly kind: ResidentCommandKind;
  readonly requestId: number;
  readonly id: ResidentId;
}

export interface ResidentPositionCommandState {
  readonly requestId: number;
  readonly id: ResidentId;
  readonly position: Vector2;
}

export interface ResidentSummonRequestState {
  readonly requestId: number;
  readonly id: ResidentId;
}

export interface ResidentCommandLifecycleState {
  readonly pending: ResidentCommandIdentity | null;
  readonly positionCommand: ResidentPositionCommandState | null;
  readonly summonRequest: ResidentSummonRequestState | null;
}

export type ResidentCommandStart =
  | { readonly kind: 'position'; readonly command: ResidentPositionCommandState }
  | { readonly kind: 'summon'; readonly request: ResidentSummonRequestState };

export function startResidentCommand(
  current: ResidentCommandLifecycleState,
  start: ResidentCommandStart,
): ResidentCommandLifecycleState {
  if (current.pending !== null) return current;

  if (start.kind === 'position') {
    return {
      pending: { kind: 'position', requestId: start.command.requestId, id: start.command.id },
      positionCommand: start.command,
      summonRequest: null,
    };
  }

  return {
    pending: { kind: 'summon', requestId: start.request.requestId, id: start.request.id },
    positionCommand: null,
    summonRequest: start.request,
  };
}

export function isResidentSearchAvailable(readiness: {
  readonly packReady: boolean;
  readonly viewport: CameraViewport;
  readonly appearanceEditorVisible: boolean;
  readonly residentDragActive: boolean;
  readonly summonPending: boolean;
  readonly commandPending: boolean;
}): boolean {
  return readiness.packReady
    && readiness.viewport.width > 0
    && readiness.viewport.height > 0
    && !readiness.appearanceEditorVisible
    && !readiness.residentDragActive
    && !readiness.summonPending
    && !readiness.commandPending;
}

export function matchesResidentCommand(
  pending: ResidentCommandIdentity | null,
  acknowledgement: ResidentCommandIdentity,
): boolean {
  return pending !== null
    && pending.kind === acknowledgement.kind
    && pending.requestId === acknowledgement.requestId
    && pending.id === acknowledgement.id;
}

export function acknowledgeResidentCommand(
  current: ResidentCommandLifecycleState,
  acknowledgement: ResidentCommandIdentity,
): ResidentCommandLifecycleState {
  if (!matchesResidentCommand(current.pending, acknowledgement)) return current;

  return {
    pending: null,
    positionCommand: acknowledgement.kind === 'position'
      && current.positionCommand !== null
      && current.positionCommand.requestId === acknowledgement.requestId
      && current.positionCommand.id === acknowledgement.id
      ? null
      : current.positionCommand,
    summonRequest: acknowledgement.kind === 'summon'
      && current.summonRequest !== null
      && current.summonRequest.requestId === acknowledgement.requestId
      && current.summonRequest.id === acknowledgement.id
      ? null
      : current.summonRequest,
  };
}

export interface ResidentFocusRequest {
  readonly id: ResidentId;
  readonly position: Vector2;
}

export interface ResidentFocusReadiness {
  readonly ready: ResidentFocusRequest | null;
  readonly pending: ResidentFocusRequest | null;
}

export function selectResidentFocusReadiness(
  request: ResidentFocusRequest | null,
  viewport: CameraViewport,
): ResidentFocusReadiness {
  if (request === null) return { ready: null, pending: null };
  if (!(viewport.width > 0 && viewport.height > 0)) return { ready: null, pending: request };
  return { ready: request, pending: null };
}
