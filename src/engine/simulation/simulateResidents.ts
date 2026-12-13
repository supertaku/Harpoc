import { chooseVisit, spotKey } from './townLife';
import { greetNeighbors } from './encounters';
import type { Direction, ResidentId, Vector2 } from '../../contracts/world';
import type { NavigationGrid } from '../pathfinding/navigationGrid';
import { findPath } from '../pathfinding/navigationGrid';
import {
  DEFAULT_RESIDENT_BEHAVIOR_PROFILE,
  type ResidentBehavior,
  type ResidentBehaviorProfile,
  type ResidentSimulationContext,
  type ResidentSimulationInput,
  type ResidentSimulationState,
  type SimulatedResident,
} from './types';

/** Excess elapsed time is discarded instead of running a long suspension catch-up loop. */
export const MAX_SIMULATION_DELTA_MS = 100;

/** Bound A* work when many residents become ready on the same simulation update. */
export const MAX_PATH_REQUESTS_PER_STEP = 4;

/** Bound movement work even when a caller supplies an unusually fast profile. */
const MAX_WAYPOINTS_PER_RESIDENT_STEP = 8;
const POSITION_EPSILON = 0.0001;

interface RandomResult {
  readonly value: number;
  readonly state: number;
}

interface ResidentStepResult {
  readonly resident: SimulatedResident;
  readonly randomState: number;
  readonly pathRequestsUsed: number;
}

/** Precompute stable walkable destinations for repeated simulation updates. */
export function createResidentSimulationContext(
  navigationGrid: NavigationGrid,
): ResidentSimulationContext {
  const walkableDestinations: Vector2[] = [];
  for (let row = 0; row < navigationGrid.rows; row += 1) {
    for (let column = 0; column < navigationGrid.columns; column += 1) {
      const index = row * navigationGrid.columns + column;
      if (navigationGrid.blocked[index]) continue;
      walkableDestinations.push(cellCenter(navigationGrid, column, row));
    }
  }

  return { navigationGrid, walkableDestinations };
}

/** Create fictional in-memory simulation state from a seed and display-safe inputs. */
export function createResidentSimulationState(
  context: ResidentSimulationContext,
  residents: readonly ResidentSimulationInput[],
  seed: number,
): ResidentSimulationState {
  let randomState = Number.isFinite(seed) ? seed >>> 0 : 0;
  const seenIds = new Set<string>();
  const simulatedResidents = residents.map((input): SimulatedResident => {
    if (seenIds.has(input.id)) throw new Error(`Duplicate resident id: ${input.id}`);
    seenIds.add(input.id);
    if (!Number.isFinite(input.position.x) || !Number.isFinite(input.position.y)) {
      throw new Error(`Resident ${input.id} has a non-finite position`);
    }

    const behaviorProfile = validateProfile(input.behaviorProfile ?? DEFAULT_RESIDENT_BEHAVIOR_PROFILE, input.id);
    const position = normalizeInitialPosition(context, input.position);
    const idle = createIdleBehavior(behaviorProfile, randomState);
    randomState = idle.randomState;

    return {
      id: input.id,
      position,
      direction: input.direction,
      behaviorProfile,
      behavior: idle.behavior,
    };
  });

  return { randomState, residents: simulatedResidents };
}

/**
 * Advance autonomous movement using only the supplied elapsed time.
 * Excess elapsed time is discarded; at most 100 ms and four route searches
 * are processed per call. Callers should stop stepping while the app is paused.
 */
export function simulateResidents(
  context: ResidentSimulationContext,
  state: ResidentSimulationState,
  elapsedMs: number,
): ResidentSimulationState {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || state.residents.length === 0) return state;
  const deltaMs = Math.min(elapsedMs, MAX_SIMULATION_DELTA_MS);
  let randomState = state.randomState;
  let pathRequestsRemaining = context.navigationGrid.columns > 100 ? 1 : MAX_PATH_REQUESTS_PER_STEP;

  const elapsed = (state.elapsed ?? 0) + deltaMs;
  const reserved = new Set<number>();
  if (context.life) {
    for (const { position, behavior } of state.residents) {
      reserved.add(spotKey(behavior.kind === 'walking' ? behavior.destination : position));
    }
  }
  const residents = state.residents.map((resident, index) => {
    const result = stepResident(context, resident, deltaMs, randomState, pathRequestsRemaining, index, elapsed, reserved);
    randomState = result.randomState;
    pathRequestsRemaining -= result.pathRequestsUsed;
    return result.resident;
  });

  if (!context.life) return { randomState, residents };
  // Check only at conversational cadence. Early arrivals wait for company.
  if (Math.floor(elapsed / 500) !== Math.floor((state.elapsed ?? 0) / 500)) {
    const { groups } = context.life;
    residents.forEach((resident, index) => {
      const { behavior, position } = resident;
      if (behavior.kind !== 'idle' || !behavior.meeting) return;
      const friend = residents.find(other => other.id !== resident.id
        && groups.get(other.id) === groups.get(resident.id)
        && other.behavior.kind === 'idle' && other.behavior.meeting
        && distanceSquared(position, other.position) <= 48 ** 2);
      residents[index] = {
        ...resident,
        direction: friend ? directionFor(friend.position.x - position.x, friend.position.y - position.y, resident.direction) : 'south',
        behavior: { ...behavior, activity: friend ? 'chat' : 'wait' },
      };
    });
    greetNeighbors(residents, context.navigationGrid, elapsed);
  }
  return { randomState, residents, elapsed };
}

/** Relocate one Resident and cancel its existing route without consuming randomness. */
export function relocateResident(
  state: ResidentSimulationState,
  id: ResidentId,
  position: Vector2,
): ResidentSimulationState {
  const index = state.residents.findIndex((resident) => resident.id === id);
  if (index < 0) return state;

  const resident = state.residents[index];
  if (!resident) return state;
  const residents = [...state.residents];
  residents[index] = {
    ...resident,
    position,
    exchange: undefined,
    behavior: state.elapsed === undefined
      ? { kind: 'idle', remainingMs: resident.behaviorProfile.minimumIdleMs }
      : { kind: 'idle', remainingMs: 2200, activity: 'wave' },
  };

  return { ...state, residents };
}

function stepResident(
  context: ResidentSimulationContext,
  resident: SimulatedResident,
  deltaMs: number,
  initialRandomState: number,
  pathRequestsRemaining: number,
  index: number,
  elapsed: number,
  reserved: Set<number>,
): ResidentStepResult {
  if (resident.behavior.kind === 'walking') {
    return advanceWalkingResident(context, resident, resident.behavior, deltaMs, initialRandomState, pathRequestsRemaining);
  }

  const remainingMs = Math.max(0, resident.behavior.remainingMs - deltaMs);
  if (remainingMs === 0 && resident.behavior.passage) {
    return {
      resident: {
        ...resident, direction: 'south',
        behavior: { kind: 'idle', remainingMs: 1400 },
      },
      randomState: initialRandomState, pathRequestsUsed: 0,
    };
  }
  if (remainingMs > 0) {
    return {
      resident: { ...resident, behavior: { ...resident.behavior, remainingMs } },
      randomState: initialRandomState,
      pathRequestsUsed: 0,
    };
  }

  if (pathRequestsRemaining <= 0 || context.walkableDestinations.length === 0) {
    return {
      resident: { ...resident, behavior: { ...resident.behavior, remainingMs: 0 } },
      randomState: initialRandomState,
      pathRequestsUsed: 0,
    };
  }

  const random = nextRandom(initialRandomState);
  const destinationIndex = Math.floor(random.value * context.walkableDestinations.length);
  const visit = context.life && chooseVisit(context.life, resident.id, index, elapsed, random.value, reserved, resident.behavior.requested, resident.position);
  // A busy single doorway stays reserved. Retry a requested errand instead of wandering away.
  const requested = resident.behavior.requested;
  if (!visit && requested !== undefined && context.life?.places.some(p => p.object.id === requested)) {
    return {
      resident: { ...resident, behavior: { ...resident.behavior, remainingMs: 600 } },
      randomState: random.state, pathRequestsUsed: 0,
    };
  }
  const fallback = context.walkableDestinations[destinationIndex];
  const destination = visit?.destination ?? (context.life && fallback && reserved.has(spotKey(fallback)) ? undefined : fallback);
  const idleRemainderMs = Math.max(0, deltaMs - resident.behavior.remainingMs);
  if (!destination || (!visit && sameCell(context.navigationGrid, resident.position, destination))) {
    const idle = createIdleBehavior(resident.behaviorProfile, random.state);
    return {
      resident: { ...resident, behavior: idle.behavior },
      randomState: idle.randomState,
      pathRequestsUsed: 0,
    };
  }

  const path = findPath(context.navigationGrid, resident.position, destination, context.doorCells);
  if (!path || path.length === 0) {
    const idle = createIdleBehavior(resident.behaviorProfile, random.state);
    return {
      resident: { ...resident, behavior: idle.behavior },
      randomState: idle.randomState,
      pathRequestsUsed: 1,
    };
  }

  const walking: ResidentBehavior = {
    kind: 'walking',
    ...(visit && { visit }),
    destination,
    path: completePathFromCurrentCell(context.navigationGrid, resident.position, path),
    waypointIndex: 0,
  };
  const startedWalking: SimulatedResident = { ...resident, behavior: walking };
  const moved = advanceWalkingResident(
    context,
    startedWalking,
    walking,
    idleRemainderMs,
    random.state,
    pathRequestsRemaining - 1,
  );
  return { ...moved, pathRequestsUsed: moved.pathRequestsUsed + 1 };
}

function advanceWalkingResident(
  context: ResidentSimulationContext,
  resident: SimulatedResident,
  initialBehavior: Extract<ResidentBehavior, { kind: 'walking' }>,
  deltaMs: number,
  initialRandomState: number,
  pathRequestsRemaining: number,
): ResidentStepResult {
  let behavior = initialBehavior;
  let position = resident.position;
  let direction = resident.direction;
  let randomState = initialRandomState;
  let pathRequestsUsed = 0;
  let distanceRemaining = resident.behaviorProfile.walkingSpeedPixelsPerSecond * deltaMs / 1000;
  let waypointsProcessed = 0;

  while (behavior.waypointIndex < behavior.path.length && waypointsProcessed < MAX_WAYPOINTS_PER_RESIDENT_STEP) {
    const waypoint = behavior.path[behavior.waypointIndex];
    if (!waypoint) break;

    if (!isWalkable(context.navigationGrid, waypoint)) {
      if (pathRequestsRemaining <= 0) {
        return {
          resident: { ...resident, position, direction, behavior },
          randomState,
          pathRequestsUsed,
        };
      }
      const replacement = findPath(context.navigationGrid, position, behavior.destination, context.doorCells);
      pathRequestsUsed += 1;
      pathRequestsRemaining -= 1;
      if (!replacement || replacement.length === 0) {
        const idle = createIdleBehavior(resident.behaviorProfile, randomState);
        return {
          resident: { ...resident, position, direction, behavior: idle.behavior },
          randomState: idle.randomState,
          pathRequestsUsed,
        };
      }
      behavior = {
        ...behavior,
        path: completePathFromCurrentCell(context.navigationGrid, position, replacement),
        waypointIndex: 0,
      };
      continue;
    }

    const dx = waypoint.x - position.x;
    const dy = waypoint.y - position.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= POSITION_EPSILON) {
      position = waypoint;
      behavior = { ...behavior, waypointIndex: behavior.waypointIndex + 1 };
      waypointsProcessed += 1;
      continue;
    }
    if (distanceRemaining <= 0) break;

    direction = directionFor(dx, dy, direction);
    if (distance <= distanceRemaining) {
      position = waypoint;
      distanceRemaining -= distance;
      behavior = { ...behavior, waypointIndex: behavior.waypointIndex + 1 };
      waypointsProcessed += 1;
    } else {
      const ratio = distanceRemaining / distance;
      position = { x: position.x + dx * ratio, y: position.y + dy * ratio };
      distanceRemaining = 0;
    }
  }

  if (behavior.waypointIndex >= behavior.path.length) {
    if (behavior.visit) {
      const { activity, duration, direction: facing, door, seated } = behavior.visit;
      return {
        resident: {
          ...resident, position, direction: facing,
          behavior: {
            kind: 'idle', remainingMs: duration, seated,
            activity: activity === 'chat' ? 'wait' : activity, meeting: activity === 'chat',
            passage: door ? { door, duration, mode: 'visit' } : undefined,
          },
        },
        randomState, pathRequestsUsed,
      };
    }
    const idle = createIdleBehavior(resident.behaviorProfile, randomState);
    return {
      resident: { ...resident, position, direction, behavior: idle.behavior },
      randomState: idle.randomState,
      pathRequestsUsed,
    };
  }

  return {
    resident: { ...resident, position, direction, behavior },
    randomState,
    pathRequestsUsed,
  };
}

function completePathFromCurrentCell(
  grid: NavigationGrid,
  current: Vector2,
  path: readonly Vector2[],
): readonly Vector2[] {
  const cell = cellAt(grid, current);
  if (!cell) return path;
  const center = cellCenter(grid, cell.column, cell.row);
  if (distanceBetween(current, center) <= POSITION_EPSILON) return path;
  if (path[0] && distanceBetween(center, path[0]) <= POSITION_EPSILON) return path;
  return [center, ...path];
}

function normalizeInitialPosition(context: ResidentSimulationContext, position: Vector2): Vector2 {
  if (isWalkable(context.navigationGrid, position) || context.walkableDestinations.length === 0) return position;
  let nearest = context.walkableDestinations[0];
  let nearestDistance = nearest ? distanceSquared(position, nearest) : Number.POSITIVE_INFINITY;
  for (let index = 1; index < context.walkableDestinations.length; index += 1) {
    const candidate = context.walkableDestinations[index];
    if (!candidate) continue;
    const candidateDistance = distanceSquared(position, candidate);
    if (candidateDistance < nearestDistance) {
      nearest = candidate;
      nearestDistance = candidateDistance;
    }
  }
  return nearest ?? position;
}

function validateProfile(profile: ResidentBehaviorProfile, residentId: string): ResidentBehaviorProfile {
  if (
    !Number.isFinite(profile.walkingSpeedPixelsPerSecond)
    || profile.walkingSpeedPixelsPerSecond <= 0
    || !Number.isFinite(profile.minimumIdleMs)
    || profile.minimumIdleMs < 0
    || !Number.isFinite(profile.maximumIdleMs)
    || profile.maximumIdleMs < profile.minimumIdleMs
  ) {
    throw new Error(`Resident ${residentId} has an invalid behavior profile`);
  }
  return { ...profile };
}

function createIdleBehavior(
  profile: ResidentBehaviorProfile,
  randomState: number,
): { readonly behavior: ResidentBehavior; readonly randomState: number } {
  const random = nextRandom(randomState);
  const durationRange = profile.maximumIdleMs - profile.minimumIdleMs;
  const remainingMs = profile.minimumIdleMs + Math.floor(random.value * (durationRange + 1));
  return { behavior: { kind: 'idle', remainingMs }, randomState: random.state };
}

function nextRandom(state: number): RandomResult {
  let value = (state + 0x6d2b79f5) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  const output = ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  return { value: output, state: (state + 0x6d2b79f5) >>> 0 };
}

function directionFor(dx: number, dy: number, fallback: Direction): Direction {
  if (Math.abs(dx) <= POSITION_EPSILON && Math.abs(dy) <= POSITION_EPSILON) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'east' : 'west';
  return dy >= 0 ? 'south' : 'north';
}

function isWalkable(grid: NavigationGrid, point: Vector2): boolean {
  const cell = cellAt(grid, point);
  return cell !== null && !grid.blocked[cell.row * grid.columns + cell.column];
}

function sameCell(grid: NavigationGrid, left: Vector2, right: Vector2): boolean {
  const leftCell = cellAt(grid, left);
  const rightCell = cellAt(grid, right);
  return !!leftCell && !!rightCell && leftCell.column === rightCell.column && leftCell.row === rightCell.row;
}

function cellAt(grid: NavigationGrid, point: Vector2): { readonly column: number; readonly row: number } | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  const column = Math.floor((point.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((point.y - grid.origin.y) / grid.tileSize.y);
  return column >= 0 && column < grid.columns && row >= 0 && row < grid.rows ? { column, row } : null;
}

function cellCenter(grid: NavigationGrid, column: number, row: number): Vector2 {
  return {
    x: grid.origin.x + column * grid.tileSize.x + grid.tileSize.x / 2,
    y: grid.origin.y + row * grid.tileSize.y + grid.tileSize.y / 2,
  };
}

function distanceBetween(left: Vector2, right: Vector2): number {
  return Math.hypot(right.x - left.x, right.y - left.y);
}

function distanceSquared(left: Vector2, right: Vector2): number {
  const dx = right.x - left.x;
  const dy = right.y - left.y;
  return dx * dx + dy * dy;
}
