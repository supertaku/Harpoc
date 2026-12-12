import type { ResidentId, Vector2 } from '../../contracts/world';
import type { WorldMap, WorldObject } from '../../contracts/world-map';
import type { NavigationGrid } from '../pathfinding/navigationGrid';
import { relocateResident } from './simulateResidents';
import type { ResidentSimulationContext, ResidentSimulationState } from './types';

export interface ResidentPositionSnapshot {
  readonly id: ResidentId;
  readonly position: Vector2;
}

export interface SummonResidentApplication {
  readonly state: ResidentSimulationState;
  readonly position: Vector2 | null;
}

/** Resolve and apply a summon from one current simulation snapshot. */
export function summonResidentToPlaza(
  map: WorldMap,
  context: ResidentSimulationContext,
  state: ResidentSimulationState,
  targetResidentId: ResidentId,
): SummonResidentApplication {
  if (!state.residents.some(({ id }) => id === targetResidentId)) return { state, position: null };

  const position = chooseSummonPosition(
    map,
    context.navigationGrid,
    targetResidentId,
    state.residents.map(({ id, position: residentPosition }) => ({ id, position: residentPosition })),
  );
  if (!position) return { state, position: null };

  return {
    state: relocateResident(state, targetResidentId, position),
    position,
  };
}

/**
 * Choose the available walkable tile center in the map's named Central plaza
 * nearest the plaza center. Grid row-major order resolves equal distances.
 */
export function chooseSummonPosition(
  map: WorldMap,
  navigationGrid: NavigationGrid,
  targetResidentId: ResidentId,
  residents: readonly ResidentPositionSnapshot[],
): Vector2 | null {
  const plaza = findCentralPlaza(map);
  if (!plaza || !isValidGrid(navigationGrid) || !isValidBounds(map.bounds)) return null;

  const rectangle = plaza;
  const right = rectangle.x + rectangle.width;
  const bottom = rectangle.y + rectangle.height;
  if (!Number.isFinite(right) || !Number.isFinite(bottom)) return null;

  const occupiedCells = new Set<number>();
  for (const resident of residents) {
    if (resident.id === targetResidentId || !isFinitePoint(resident.position)) continue;
    const column = Math.floor((resident.position.x - navigationGrid.origin.x) / navigationGrid.tileSize.x);
    const row = Math.floor((resident.position.y - navigationGrid.origin.y) / navigationGrid.tileSize.y);
    if (column < 0 || column >= navigationGrid.columns || row < 0 || row >= navigationGrid.rows) continue;
    occupiedCells.add(row * navigationGrid.columns + column);
  }

  const plazaCenter = {
    x: rectangle.x + rectangle.width / 2,
    y: rectangle.y + rectangle.height / 2,
  };
  let selected: Vector2 | null = null;
  let selectedDistance = Number.POSITIVE_INFINITY;

  const { origin, tileSize } = navigationGrid;
  const firstRow = Math.max(0, Math.floor((rectangle.y - origin.y) / tileSize.y));
  const firstColumn = Math.max(0, Math.floor((rectangle.x - origin.x) / tileSize.x));
  const endRow = Math.min(navigationGrid.rows, Math.ceil((bottom - origin.y) / tileSize.y));
  const endColumn = Math.min(navigationGrid.columns, Math.ceil((right - origin.x) / tileSize.x));
  for (let row = firstRow; row < endRow; row++) {
    for (let column = firstColumn; column < endColumn; column++) {
      const index = row * navigationGrid.columns + column;
      if (navigationGrid.blocked[index] !== false || occupiedCells.has(index)) continue;

      const position = {
        x: navigationGrid.origin.x + column * navigationGrid.tileSize.x + navigationGrid.tileSize.x / 2,
        y: navigationGrid.origin.y + row * navigationGrid.tileSize.y + navigationGrid.tileSize.y / 2,
      };
      if (!isFinitePoint(position)
        || position.x < rectangle.x || position.x >= right
        || position.y < rectangle.y || position.y >= bottom
        || position.x < map.bounds.x || position.x >= map.bounds.x + map.bounds.width
        || position.y < map.bounds.y || position.y >= map.bounds.y + map.bounds.height) {
        continue;
      }

      const distance = distanceSquared(position, plazaCenter);
      // Iteration is row-major, so retaining the first equal-distance candidate
      // gives the documented stable tie-break.
      if (Number.isFinite(distance) && distance < selectedDistance) {
        selected = position;
        selectedDistance = distance;
      }
    }
  }

  return selected;
}

function findCentralPlaza(map: WorldMap): Extract<WorldObject['geometry'], { kind: 'rectangle' }> | null {
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;

    const plaza = layer.objects.find((object) => object.name === 'Central plaza'
      && object.className === 'zone'
      && object.properties.zone === 'plaza'
      && object.properties.role === 'walkable'
      && object.properties.walkable === true);
    if (plaza) return plaza.geometry.kind === 'rectangle' ? plaza.geometry : null;
  }

  return null;
}

function isValidGrid(grid: NavigationGrid): boolean {
  return Number.isSafeInteger(grid.columns)
    && grid.columns > 0
    && Number.isSafeInteger(grid.rows)
    && grid.rows > 0
    && Number.isFinite(grid.origin.x)
    && Number.isFinite(grid.origin.y)
    && Number.isFinite(grid.tileSize.x)
    && grid.tileSize.x > 0
    && Number.isFinite(grid.tileSize.y)
    && grid.tileSize.y > 0
    && grid.blocked.length === grid.columns * grid.rows;
}

function isValidBounds(bounds: WorldMap['bounds']): boolean {
  return Number.isFinite(bounds.x)
    && Number.isFinite(bounds.y)
    && Number.isFinite(bounds.width)
    && bounds.width > 0
    && Number.isFinite(bounds.height)
    && bounds.height > 0
    && Number.isFinite(bounds.x + bounds.width)
    && Number.isFinite(bounds.y + bounds.height);
}

function isFinitePoint(point: Vector2): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function distanceSquared(left: Vector2, right: Vector2): number {
  const x = left.x - right.x;
  const y = left.y - right.y;
  return x * x + y * y;
}
