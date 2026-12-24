import { describe, expect, it } from '@jest/globals';
import { findPath, type NavigationGrid } from '../../src/engine/pathfinding/navigationGrid';

/** Draw a grid of 10 by 10 cells: '#' is blocked and '.' is open. */
function gridOf(...rows: string[]): NavigationGrid {
  return {
    columns: rows[0]!.length,
    rows: rows.length,
    tileSize: { x: 10, y: 10 },
    origin: { x: 0, y: 0 },
    blocked: rows.flatMap((row) => [...row].map((cell) => cell === '#')),
  };
}

describe('navigation grid pathfinding', () => {
  it('finds an open-grid route through tile centers including the destination', () => {
    const grid = gridOf('....', '....', '....');

    expect(findPath(grid, { x: 5, y: 15 }, { x: 35, y: 15 })).toEqual([
      { x: 15, y: 15 },
      { x: 25, y: 15 },
      { x: 35, y: 15 },
    ]);
  });

  it('routes around an obstacle using the shortest detour', () => {
    const grid = gridOf('...', '.#.', '...');

    expect(findPath(grid, { x: 5, y: 15 }, { x: 25, y: 15 })).toEqual([
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 25, y: 5 },
      { x: 25, y: 15 },
    ]);
  });

  it('returns null for destinations at or beyond the map bounds and non-finite endpoints', () => {
    const grid = gridOf('..', '..');
    const start = { x: 5, y: 5 };

    expect(findPath(grid, start, { x: 20, y: 5 })).toBeNull();
    expect(findPath(grid, start, { x: Number.NaN, y: 5 })).toBeNull();
    expect(findPath(grid, { x: -1, y: 5 }, start)).toBeNull();
  });

  it('returns null when a full obstacle barrier makes the destination unreachable', () => {
    const grid = gridOf('.#.', '.#.', '.#.');

    expect(findPath(grid, { x: 5, y: 15 }, { x: 25, y: 15 })).toBeNull();
  });

  it('returns a one-point path when start and destination are in the same cell', () => {
    const grid = gridOf('..', '..');

    expect(findPath(grid, { x: 1, y: 1 }, { x: 9, y: 9 })).toEqual([{ x: 5, y: 5 }]);
  });

  it('uses a stable route when equally short paths are available', () => {
    const grid = gridOf('...', '...', '...');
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
