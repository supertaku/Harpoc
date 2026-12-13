import { townPlaces } from './townLife';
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
 * Seed fictional Residents on walkable tile centers. Small groups start near
 * the Tiled spawn marker; larger groups without requested positions are spread
 * across the map interior. A map with no walkable cells yields an empty
 * simulation rather than placing Residents inside blocked geometry.
 */
export function createCommunityResidentSimulation(
  map: WorldMap,
  residentIds: readonly ResidentId[],
  seed: number,
  initialPositions: ReadonlyMap<ResidentId, Vector2> = new Map(),
  priorityResidentIds: readonly ResidentId[] = [],
  groups: ReadonlyMap<ResidentId, number> = new Map(),
): CommunityResidentSimulation {
  const navigation = createResidentSimulationContext(createNavigationGrid(map));
  const places = townPlaces(map, navigation.walkableDestinations);
  const doorCells = new Set(navigation.navigationGrid.doorsteps);
  const context = places.length ? { ...navigation, life: { places, groups }, doorCells } : navigation;
  const spawn = communitySpawnPoint(map);
  const nearbyWalkable = context.walkableDestinations
    .map((position, index) => ({ position, index, distance: distanceSquared(position, spawn) }))
    .sort((left, right) => left.distance - right.distance || left.index - right.index)
    .map(({ position }) => position);
  const edgeMarginX = map.tileSize.x * 3;
  const edgeMarginY = map.tileSize.y * 3;
  const interiorWalkable = nearbyWalkable
    .filter(position => (
      !doorCells.has(Math.floor((position.y - map.bounds.y) / map.tileSize.y) * map.columns
        + Math.floor((position.x - map.bounds.x) / map.tileSize.x))
      && position.x >= map.bounds.x + edgeMarginX
      && position.x <= map.bounds.x + map.bounds.width - edgeMarginX
      && position.y >= map.bounds.y + edgeMarginY
      && position.y <= map.bounds.y + map.bounds.height - edgeMarginY
    ));
  const spreadInitialResidents = residentIds.length >= 10
    && initialPositions.size === 0
    && interiorWalkable.length >= residentIds.length;
  const defaultPositions = spreadInitialResidents ? interiorWalkable : nearbyWalkable;
  const available = new Map(nearbyWalkable.map(p => [tileKey(p), p]));
  const positionByResident = new Map<ResidentId, Vector2>();
  const occupiedTiles = new Set<string>();
  const residentIndex = new Map(residentIds.map((id, index) => [id, index] as const));
  const knownResidents = new Set(residentIds);
  const orderedResidentIds = [
    ...new Set([
      ...priorityResidentIds.filter((id) => knownResidents.has(id)),
      ...residentIds,
    ]),
  ];

  if (nearbyWalkable.length > 0) {
    orderedResidentIds.forEach((id) => {
      const index = residentIndex.get(id) ?? 0;
      const requestedPosition = initialPositions.get(id);
      const target = requestedPosition
        ?? (spreadInitialResidents
          ? defaultPositions[Math.floor(index * (defaultPositions.length - 1) / Math.max(1, residentIds.length - 1))]!
          : nearbyWalkable[index % nearbyWalkable.length]!);
      const position = available.get(tileKey(target))
        ?? nearestWalkablePosition(nearbyWalkable, target, occupiedTiles)
        ?? nearestWalkablePosition(nearbyWalkable, target)!;
      available.delete(tileKey(position));
      occupiedTiles.add(tileKey(position));
      positionByResident.set(id, position);
    });
  }

  const residents = nearbyWalkable.length === 0
    ? []
    : residentIds.map((id, i) => ({
      id, position: positionByResident.get(id)!, direction: 'south' as const,
      behaviorProfile: places.length ? {
        walkingSpeedPixelsPerSecond: 26 + (i % 5) * 4,
        minimumIdleMs: 900, maximumIdleMs: 3200,
      } : undefined,
    }));

  return {
    context,
    state: createResidentSimulationState(context, residents, seed),
  };
}

function nearestWalkablePosition(
  positions: readonly Vector2[],
  target: Vector2,
  occupiedTiles: ReadonlySet<string> = new Set(),
): Vector2 | undefined {
  let nearest: Vector2 | undefined;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const position of positions) {
    if (occupiedTiles.has(tileKey(position))) continue;
    const distance = distanceSquared(position, target);
    if (distance < nearestDistance) {
      nearest = position;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function tileKey(position: Vector2): string {
  return `${position.x},${position.y}`;
}

function distanceSquared(left: Vector2, right: Vector2): number {
  const dx = left.x - right.x;
  const dy = left.y - right.y;
  return dx * dx + dy * dy;
}
