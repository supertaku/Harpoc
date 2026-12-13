import type { AssetDefinition, AssetRectangle } from '../../assets/types';
import { assetFrame } from '../../assets/rendering/placement';
import type { ResidentId, Vector2 } from '../../contracts/world';
import type { CameraState } from '../../contracts/world-map';
import { screenToWorld } from '../camera/geometry';
import type { NavigationGrid } from '../pathfinding/navigationGrid';

/** Hit rectangle relative to the resident's map-pixel anchor. */
export type ResidentHitBounds = AssetRectangle;

/** The only resident data required for pointer hit testing. */
export interface ResidentInteractionTarget {
  readonly id: ResidentId;
  readonly position: Vector2;
  readonly hitBounds: ResidentHitBounds;
}

export interface ResidentDrag {
  readonly residentId: ResidentId;
  readonly startPosition: Vector2;
  readonly position: Vector2;
  /** Keep the resident at the same point under the pointer throughout the drag. */
  readonly pointerOffset: Vector2;
}

/** UI interaction state stays separate from resident simulation state. */
export interface ResidentInteractionState {
  readonly selectedResidentId: ResidentId | null;
  readonly drag: ResidentDrag | null;
}

export interface ResidentDropResult {
  readonly state: ResidentInteractionState;
  /** Always returns the final position, including the original point on an invalid drop. */
  readonly positionUpdate: { readonly residentId: ResidentId; readonly position: Vector2 } | null;
  readonly committed: boolean;
}

/**
 * Derive an anchor-relative hit rectangle from the manifest frame.
 * Explicit collision bounds take precedence; otherwise the visible frame is used.
 */
export function residentHitBoundsForAsset(definition: AssetDefinition, scale = 1): ResidentHitBounds {
  const frame = assetFrame(definition);
  const bounds = definition.collisionBounds ?? { x: 0, y: 0, width: frame.width, height: frame.height };
  const anchor = definition.anchor ?? { x: frame.width / 2, y: frame.height };
  return {
    x: (bounds.x - anchor.x) * scale,
    y: (bounds.y - anchor.y) * scale,
    width: bounds.width * scale,
    height: bounds.height * scale,
  };
}

export function createResidentInteractionState(
  selectedResidentId: ResidentId | null = null,
): ResidentInteractionState {
  return { selectedResidentId, drag: null };
}

/** Worklet leaf helpers must initialize before the exported worklets that capture them. */
function isFinitePoint(point: Vector2): boolean {
  'worklet';
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function isInvertibleCamera(camera: CameraState): boolean {
  'worklet';
  return Number.isFinite(camera.zoom) && camera.zoom > 0
    && isFinitePoint(camera.translation);
}

function contains(anchor: Vector2, bounds: ResidentHitBounds, point: Vector2): boolean {
  'worklet';
  return Number.isFinite(bounds.x)
    && Number.isFinite(bounds.y)
    && Number.isFinite(bounds.width)
    && Number.isFinite(bounds.height)
    && bounds.width > 0
    && bounds.height > 0
    && point.x >= anchor.x + bounds.x
    && point.x < anchor.x + bounds.x + bounds.width
    && point.y >= anchor.y + bounds.y
    && point.y < anchor.y + bounds.y + bounds.height;
}

function distanceSquared(left: Vector2, right: Vector2): number {
  'worklet';
  const dx = left.x - right.x;
  const dy = left.y - right.y;
  return dx * dx + dy * dy;
}

export function walkableTileCenter(grid: NavigationGrid, point: Vector2): Vector2 | null {
  'worklet';
  if (!isFinitePoint(point) || grid.tileSize.x <= 0 || grid.tileSize.y <= 0) return null;
  const column = Math.floor((point.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((point.y - grid.origin.y) / grid.tileSize.y);
  if (column < 0 || column >= grid.columns || row < 0 || row >= grid.rows) return null;
  const index = row * grid.columns + column;
  if (grid.blocked[index] !== false || grid.doorsteps?.includes(index)) return null;

  return {
    x: grid.origin.x + column * grid.tileSize.x + grid.tileSize.x / 2,
    y: grid.origin.y + row * grid.tileSize.y + grid.tileSize.y / 2,
  };
}

/** Hit-test in world coordinates and choose the nearest anchor when bounds overlap. */
export function hitTestResident(
  screenPoint: Vector2,
  camera: CameraState,
  residents: readonly ResidentInteractionTarget[],
): ResidentId | null {
  'worklet';
  if (!isInvertibleCamera(camera) || !isFinitePoint(screenPoint)) return null;
  const worldPoint = screenToWorld(screenPoint, camera);
  if (!isFinitePoint(worldPoint)) return null;
  let nearestId: ResidentId | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const resident of residents) {
    if (!isFinitePoint(resident.position) || !contains(resident.position, resident.hitBounds, worldPoint)) continue;
    const distance = distanceSquared(worldPoint, resident.position);
    if (!Number.isFinite(distance)) continue;
    if (
      distance < nearestDistance
      || (distance === nearestDistance && nearestId !== null && resident.id < nearestId)
    ) {
      nearestId = resident.id;
      nearestDistance = distance;
    }
  }

  return nearestId;
}

/** Select and begin a drag only when the pointer starts inside a resident's hit bounds. */
export function beginResidentDrag(
  state: ResidentInteractionState,
  screenPoint: Vector2,
  camera: CameraState,
  residents: readonly ResidentInteractionTarget[],
): ResidentInteractionState {
  'worklet';
  if (!isInvertibleCamera(camera) || !isFinitePoint(screenPoint)) return state;
  const residentId = hitTestResident(screenPoint, camera, residents);
  if (residentId === null) return state;

  const resident = residents.find((candidate) => candidate.id === residentId);
  if (!resident) return state;
  const pointerWorld = screenToWorld(screenPoint, camera);

  return {
    selectedResidentId: residentId,
    drag: {
      residentId,
      startPosition: resident.position,
      position: resident.position,
      pointerOffset: {
        x: resident.position.x - pointerWorld.x,
        y: resident.position.y - pointerWorld.y,
      },
    },
  };
}

/** Update the temporary drag position; callers may render this without mutating simulation data. */
export function moveResidentDrag(
  state: ResidentInteractionState,
  screenPoint: Vector2,
  camera: CameraState,
): ResidentInteractionState {
  'worklet';
  if (!state.drag || !isInvertibleCamera(camera) || !isFinitePoint(screenPoint)) return state;
  const pointerWorld = screenToWorld(screenPoint, camera);
  if (!isFinitePoint(pointerWorld)) return state;
  const position = {
    x: pointerWorld.x + state.drag.pointerOffset.x,
    y: pointerWorld.y + state.drag.pointerOffset.y,
  };
  if (!isFinitePoint(position)) return state;
  return {
    ...state,
    drag: {
      ...state.drag,
      position,
    },
  };
}

/**
 * Finish a drag at the destination tile center. Invalid or blocked drops return
 * the captured start position, leaving the selected resident selected.
 */
export function finishResidentDrag(
  state: ResidentInteractionState,
  screenPoint: Vector2,
  camera: CameraState,
  navigationGrid: NavigationGrid,
): ResidentDropResult {
  'worklet';
  const drag = state.drag;
  if (!drag) return { state, positionUpdate: null, committed: false };

  const pointerWorld = isInvertibleCamera(camera) && isFinitePoint(screenPoint)
    ? screenToWorld(screenPoint, camera)
    : null;
  const requestedPosition = pointerWorld
    ? {
      x: pointerWorld.x + drag.pointerOffset.x,
      y: pointerWorld.y + drag.pointerOffset.y,
    }
    : null;
  const destination = requestedPosition && isFinitePoint(requestedPosition)
    ? walkableTileCenter(navigationGrid, requestedPosition)
    : null;
  const committed = destination !== null;

  return {
    state: { selectedResidentId: state.selectedResidentId, drag: null },
    positionUpdate: {
      residentId: drag.residentId,
      position: destination ?? drag.startPosition,
    },
    committed,
  };
}

/** Cancel preview movement without changing selection or the resident's position. */
export function cancelResidentDrag(state: ResidentInteractionState): ResidentInteractionState {
  'worklet';
  if (!state.drag) return state;
  return { selectedResidentId: state.selectedResidentId, drag: null };
}
