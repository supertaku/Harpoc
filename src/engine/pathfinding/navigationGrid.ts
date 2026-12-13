import type { Vector2 } from '../../contracts/world';
import type { WorldMap, WorldObject, WorldObjectGeometry } from '../../contracts/world-map';
import { doorwayFor } from '../simulation/doorway';

/** A four-neighbour walkability grid in map pixels. `blocked` is row-major. */
export interface NavigationGrid {
  readonly columns: number;
  readonly rows: number;
  readonly tileSize: Vector2;
  readonly origin: Vector2;
  readonly blocked: readonly boolean[];
  readonly doorsteps?: readonly number[];
}

interface GridCell {
  readonly column: number;
  readonly row: number;
}

interface QueueEntry {
  readonly index: number;
  readonly cost: number;
  readonly heuristic: number;
  readonly estimate: number;
  readonly order: number;
}

/** Build a walkability grid from normalized Tiled objects. Unmarked cells are walkable. */
export function createNavigationGrid(map: WorldMap): NavigationGrid {
  const blocked = new Array<boolean>(map.columns * map.rows).fill(false);
  const doorsteps: number[] = [];

  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;

    for (const object of layer.objects) {
      const door = doorwayFor(object, map.tileSize);
      if (door) {
        const column = Math.floor((door.approach.x - map.bounds.x) / map.tileSize.x);
        const row = Math.floor((door.approach.y - map.bounds.y) / map.tileSize.y);
        doorsteps.push(row * map.columns + column);
      }
      if (!blocksMovement(object)) continue;
      blockGeometry(blocked, map, object.geometry);
    }
  }

  return {
    columns: map.columns,
    rows: map.rows,
    tileSize: map.tileSize,
    origin: { x: map.bounds.x, y: map.bounds.y },
    blocked,
    ...(doorsteps.length ? { doorsteps } : {}),
  };
}

/**
 * Find a deterministic four-neighbour A* route between map-pixel positions.
 * The returned points are tile centers, including the destination tile center.
 * Invalid, blocked, or unreachable endpoints return `null`.
 */
export function findPath(
  grid: NavigationGrid,
  start: Vector2,
  destination: Vector2,
  terminalCells?: ReadonlySet<number>,
): readonly Vector2[] | null {
  const startCell = cellAt(grid, start);
  const destinationCell = cellAt(grid, destination);
  if (!startCell || !destinationCell) return null;

  const startIndex = cellIndex(grid, startCell);
  const destinationIndex = cellIndex(grid, destinationCell);
  if (grid.blocked[startIndex] || grid.blocked[destinationIndex]) return null;
  if (startIndex === destinationIndex) return [cellCenter(grid, destinationCell)];

  const cellCount = grid.columns * grid.rows;
  const costs = new Float64Array(cellCount);
  costs.fill(Number.POSITIVE_INFINITY);
  const parents = new Int32Array(cellCount);
  parents.fill(-1);
  const closed = new Uint8Array(cellCount);
  const open: QueueEntry[] = [];
  let insertionOrder = 0;

  costs[startIndex] = 0;
  const startHeuristic = manhattan(startCell, destinationCell);
  push(open, {
    index: startIndex,
    cost: 0,
    heuristic: startHeuristic,
    estimate: startHeuristic,
    order: insertionOrder++,
  });

  while (open.length > 0) {
    const current = pop(open);
    if (!current) break;
    if (closed[current.index] || current.cost !== costs[current.index]) continue;
    if (current.index === destinationIndex) {
      return reconstructPath(grid, parents, startIndex, destinationIndex);
    }

    closed[current.index] = 1;
    const currentCell = cellFromIndex(grid, current.index);
    for (const nextCell of neighbours(currentCell)) {
      if (!isInside(grid, nextCell)) continue;
      const nextIndex = cellIndex(grid, nextCell);
      if (closed[nextIndex] || grid.blocked[nextIndex]) continue;
      if (nextIndex !== destinationIndex && terminalCells?.has(nextIndex)) continue;

      const nextCost = current.cost + 1;
      if (nextCost >= costs[nextIndex]) continue;

      costs[nextIndex] = nextCost;
      parents[nextIndex] = current.index;
      const heuristic = manhattan(nextCell, destinationCell);
      push(open, {
        index: nextIndex,
        cost: nextCost,
        heuristic,
        estimate: nextCost + heuristic,
        order: insertionOrder++,
      });
    }
  }

  return null;
}

function blocksMovement(object: WorldObject): boolean {
  return object.className === 'collision' || object.properties.walkable === false;
}

function blockGeometry(blocked: boolean[], map: WorldMap, geometry: WorldObjectGeometry): void {
  if (geometry.kind === 'point') return;

  const left = Math.max(map.bounds.x, geometry.x);
  const top = Math.max(map.bounds.y, geometry.y);
  const right = Math.min(map.bounds.x + map.bounds.width, geometry.x + geometry.width);
  const bottom = Math.min(map.bounds.y + map.bounds.height, geometry.y + geometry.height);
  if (right <= left || bottom <= top) return;

  const firstColumn = Math.max(0, Math.floor((left - map.bounds.x) / map.tileSize.x));
  const firstRow = Math.max(0, Math.floor((top - map.bounds.y) / map.tileSize.y));
  const lastColumn = Math.min(map.columns - 1, Math.ceil((right - map.bounds.x) / map.tileSize.x) - 1);
  const lastRow = Math.min(map.rows - 1, Math.ceil((bottom - map.bounds.y) / map.tileSize.y) - 1);

  for (let row = firstRow; row <= lastRow; row += 1) {
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      blocked[row * map.columns + column] = true;
    }
  }
}

function cellAt(grid: NavigationGrid, point: Vector2): GridCell | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  const column = Math.floor((point.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((point.y - grid.origin.y) / grid.tileSize.y);
  const cell = { column, row };
  return isInside(grid, cell) ? cell : null;
}

function isInside(grid: NavigationGrid, cell: GridCell): boolean {
  return cell.column >= 0
    && cell.column < grid.columns
    && cell.row >= 0
    && cell.row < grid.rows;
}

function cellIndex(grid: NavigationGrid, cell: GridCell): number {
  return cell.row * grid.columns + cell.column;
}

function cellFromIndex(grid: NavigationGrid, index: number): GridCell {
  return { column: index % grid.columns, row: Math.floor(index / grid.columns) };
}

function cellCenter(grid: NavigationGrid, cell: GridCell): Vector2 {
  return {
    x: grid.origin.x + cell.column * grid.tileSize.x + grid.tileSize.x / 2,
    y: grid.origin.y + cell.row * grid.tileSize.y + grid.tileSize.y / 2,
  };
}

function neighbours(cell: GridCell): readonly GridCell[] {
  return [
    { column: cell.column, row: cell.row - 1 },
    { column: cell.column + 1, row: cell.row },
    { column: cell.column, row: cell.row + 1 },
    { column: cell.column - 1, row: cell.row },
  ];
}

function manhattan(left: GridCell, right: GridCell): number {
  return Math.abs(left.column - right.column) + Math.abs(left.row - right.row);
}

function reconstructPath(
  grid: NavigationGrid,
  parents: Int32Array,
  startIndex: number,
  destinationIndex: number,
): readonly Vector2[] {
  const indices = [destinationIndex];
  let current = destinationIndex;

  while (current !== startIndex) {
    current = parents[current];
    if (current < 0) return [];
    indices.push(current);
  }

  indices.reverse();
  return indices.slice(1).map((index) => cellCenter(grid, cellFromIndex(grid, index)));
}

function compareEntries(left: QueueEntry, right: QueueEntry): number {
  return left.estimate - right.estimate
    || left.heuristic - right.heuristic
    || left.order - right.order;
}

function push(queue: QueueEntry[], entry: QueueEntry): void {
  queue.push(entry);
  let index = queue.length - 1;

  while (index > 0) {
    const parentIndex = Math.floor((index - 1) / 2);
    const parent = queue[parentIndex];
    const current = queue[index];
    if (compareEntries(parent, current) <= 0) break;
    queue[parentIndex] = current;
    queue[index] = parent;
    index = parentIndex;
  }
}

function pop(queue: QueueEntry[]): QueueEntry | undefined {
  if (queue.length === 0) return undefined;
  const first = queue[0];
  const last = queue.pop();
  if (queue.length > 0 && last) {
    queue[0] = last;
    let index = 0;

    while (true) {
      const leftIndex = index * 2 + 1;
      const rightIndex = leftIndex + 1;
      let smallestIndex = index;

      if (leftIndex < queue.length && compareEntries(queue[leftIndex], queue[smallestIndex]) < 0) {
        smallestIndex = leftIndex;
      }
      if (rightIndex < queue.length && compareEntries(queue[rightIndex], queue[smallestIndex]) < 0) {
        smallestIndex = rightIndex;
      }
      if (smallestIndex === index) break;

      const current = queue[index];
      queue[index] = queue[smallestIndex];
      queue[smallestIndex] = current;
      index = smallestIndex;
    }
  }
  return first;
}
