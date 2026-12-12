import type { ResidentId, Vector2 } from '../../contracts/world';
import type { WorldMap } from '../../contracts/world-map';
import { createNavigationGrid } from '../pathfinding/navigationGrid';
import {
  createResidentSimulationContext,
  createResidentSimulationState,
} from './simulateResidents';
import type {
  ResidentSimulationContext,
  ResidentSimulationState,
} from './types';

export interface CommunityResidentSimulation {
  readonly context: ResidentSimulationContext;
  readonly state: ResidentSimulationState;
}

/** Return the center or point of the map's first Tiled `spawn` object. */
export function communitySpawnPoint(map: WorldMap): Vector2 {
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;
    const spawn = layer.objects.find((object) => object.className === 'spawn');
    if (!spawn) continue;

    const geometry = spawn.geometry;
    if (geometry.kind === 'point') return { x: geometry.x, y: geometry.y };
    if (geometry.kind === 'rectangle') {
      return { x: geometry.x + geometry.width / 2, y: geometry.y + geometry.height / 2 };
    }
    return { x: geometry.x + geometry.width / 2, y: geometry.y + geometry.height };
  }

  return {
    x: map.bounds.x + map.bounds.width / 2,
    y: map.bounds.y + map.bounds.height / 2,
  };
}

/**
 * Seed fictional Residents on unique walkable tile centers nearest the Tiled
 * spawn marker. If the map has fewer walkable cells than Residents, cells are
 * reused in stable nearest-first order; a map with no walkable cells yields an
 * empty simulation rather than placing Residents inside blocked geometry.
 */
export function createCommunityResidentSimulation(
  map: WorldMap,
  residentIds: readonly ResidentId[],
  seed: number,
  initialPositions: ReadonlyMap<ResidentId, Vector2> = new Map(),
): CommunityResidentSimulation {
  const context = createResidentSimulationContext(createNavigationGrid(map));
  const spawn = communitySpawnPoint(map);
  const nearbyWalkable = context.walkableDestinations
    .map((position, index) => ({ position, index, distance: distanceSquared(position, spawn) }))
    .sort((left, right) => left.distance - right.distance || left.index - right.index)
    .map(({ position }) => position);

  const residents = nearbyWalkable.length === 0
    ? []
    : residentIds.map((id, index) => {
      const requestedPosition = initialPositions.get(id);
      const position = requestedPosition
        ? nearestWalkablePosition(nearbyWalkable, requestedPosition)
        : nearbyWalkable[index % nearbyWalkable.length]!;
      return { id, position, direction: 'south' as const };
    });

  return {
    context,
    state: createResidentSimulationState(context, residents, seed),
  };
}

function nearestWalkablePosition(positions: readonly Vector2[], target: Vector2): Vector2 {
  let nearest = positions[0]!;
  let nearestDistance = distanceSquared(nearest, target);
  for (const position of positions.slice(1)) {
    const distance = distanceSquared(position, target);
    if (distance < nearestDistance) {
      nearest = position;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function distanceSquared(left: Vector2, right: Vector2): number {
  const dx = left.x - right.x;
  const dy = left.y - right.y;
  return dx * dx + dy * dy;
}
