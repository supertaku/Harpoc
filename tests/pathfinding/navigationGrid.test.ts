import { describe, expect, it } from '@jest/globals';
import { createNavigationGrid, findPath } from '../../src/engine/pathfinding/navigationGrid';
import type {
  WorldLayer,
  WorldMap,
  WorldObject,
  WorldObjectGeometry,
  WorldPropertyValue,
} from '../../src/contracts/world-map';

function mapWithLayers(
  columns: number,
  rows: number,
  layers: readonly WorldLayer[] = [],
): WorldMap {
  return {
    id: 'path-test-map',
    columns,
    rows,
    tileSize: { x: 10, y: 10 },
    bounds: { x: 0, y: 0, width: columns * 10, height: rows * 10 },
    layers,
  };
}

function object(
  id: number,
  geometry: WorldObjectGeometry,
  options: { readonly className?: string; readonly properties?: Readonly<Record<string, WorldPropertyValue>> } = {},
): WorldObject {
  return {
    id,
    name: `object-${id}`,
    className: options.className ?? '',
    order: id,
    geometry,
    properties: options.properties ?? {},
  };
}

function objectLayer(objects: readonly WorldObject[]): WorldLayer {
  return {
    kind: 'object',
    id: 1,
    name: 'Obstacles',
    order: 0,
    visible: true,
    objects,
  };
}

describe('navigation grid pathfinding', () => {
  it('finds an open-grid route through tile centers including the destination', () => {
    const grid = createNavigationGrid(mapWithLayers(4, 3));

    expect(findPath(grid, { x: 5, y: 15 }, { x: 35, y: 15 })).toEqual([
      { x: 15, y: 15 },
      { x: 25, y: 15 },
      { x: 35, y: 15 },
    ]);
  });

  it('routes around an obstacle using the shortest detour', () => {
    const obstacle = object(1, { kind: 'rectangle', x: 10, y: 10, width: 10, height: 10 }, {
      className: 'collision',
    });
    const grid = createNavigationGrid(mapWithLayers(3, 3, [objectLayer([obstacle])]));

    expect(findPath(grid, { x: 5, y: 15 }, { x: 25, y: 15 })).toEqual([
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 25, y: 5 },
      { x: 25, y: 15 },
    ]);
  });

  it('blocks every intersected cell of collision rectangles and non-walkable tile objects', () => {
    const rectangle = object(1, { kind: 'rectangle', x: 10, y: 0, width: 10, height: 20 }, {
      className: 'collision',
    });
    const tileObject = object(2, {
      kind: 'tile',
      x: 30,
      y: 10,
      width: 10,
      height: 10,
      assetId: 'prop.tree.oak',
      transform: { flipHorizontal: false, flipVertical: false, flipDiagonal: false },
    }, { properties: { walkable: false } });
    const grid = createNavigationGrid(mapWithLayers(4, 2, [objectLayer([rectangle, tileObject])]));

    expect(grid.blocked).toEqual([false, true, false, false, false, true, false, true]);
  });

  it('clips collision geometry to map bounds', () => {
    const partlyOutside = object(1, { kind: 'rectangle', x: -5, y: 0, width: 15, height: 10 }, {
      className: 'collision',
    });
    const outside = object(2, { kind: 'rectangle', x: 30, y: 0, width: 10, height: 10 }, {
      className: 'collision',
    });
    const grid = createNavigationGrid(mapWithLayers(2, 1, [objectLayer([partlyOutside, outside])]));

    expect(grid.blocked).toEqual([true, false]);
  });

  it('returns null for destinations at or beyond the map bounds and non-finite endpoints', () => {
    const grid = createNavigationGrid(mapWithLayers(2, 2));
    const start = { x: 5, y: 5 };

    expect(findPath(grid, start, { x: 20, y: 5 })).toBeNull();
    expect(findPath(grid, start, { x: Number.NaN, y: 5 })).toBeNull();
    expect(findPath(grid, { x: -1, y: 5 }, start)).toBeNull();
  });

  it('returns null when a full obstacle barrier makes the destination unreachable', () => {
    const barrier = object(1, { kind: 'rectangle', x: 10, y: 0, width: 10, height: 30 }, {
      className: 'collision',
    });
    const grid = createNavigationGrid(mapWithLayers(3, 3, [objectLayer([barrier])]));

    expect(findPath(grid, { x: 5, y: 15 }, { x: 25, y: 15 })).toBeNull();
  });

  it('returns a one-point path when start and destination are in the same cell', () => {
    const grid = createNavigationGrid(mapWithLayers(2, 2));

    expect(findPath(grid, { x: 1, y: 1 }, { x: 9, y: 9 })).toEqual([{ x: 5, y: 5 }]);
  });

  it('uses a stable route when equally short paths are available', () => {
    const grid = createNavigationGrid(mapWithLayers(3, 3));
    const expected = [
      { x: 15, y: 5 },
      { x: 25, y: 5 },
      { x: 25, y: 15 },
      { x: 25, y: 25 },
    ];

    expect(findPath(grid, { x: 5, y: 5 }, { x: 25, y: 25 })).toEqual(expected);
    expect(findPath(grid, { x: 5, y: 5 }, { x: 25, y: 25 })).toEqual(expected);
  });
});
