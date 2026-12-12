import { describe, expect, it } from '@jest/globals';
import type { ResidentId } from '../../src/contracts/world';
import type { WorldLayer, WorldMap, WorldObject, WorldObjectGeometry } from '../../src/contracts/world-map';
import { communitySpawnPoint, createCommunityResidentSimulation } from '../../src/engine/simulation/communityResidents';

function mapWithLayers(
  columns: number,
  rows: number,
  layers: readonly WorldLayer[] = [],
  boundsOrigin = { x: 0, y: 0 },
): WorldMap {
  return {
    id: 'community-resident-test-map',
    columns,
    rows,
    tileSize: { x: 10, y: 10 },
    bounds: { ...boundsOrigin, width: columns * 10, height: rows * 10 },
    layers,
  };
}

function worldObject(
  id: number,
  className: string,
  geometry: WorldObjectGeometry,
): WorldObject {
  return { id, name: `object-${id}`, className, order: id, geometry, properties: {} };
}

function objectLayer(objects: readonly WorldObject[]): WorldLayer {
  return { kind: 'object', id: 1, name: 'World objects', order: 0, visible: true, objects };
}

const residentIds: readonly ResidentId[] = [
  'demo-resident-mail',
  'demo-resident-library',
  'demo-resident-games',
];

describe('community resident spawn seeding', () => {
  it('reads point, rectangle, and tile spawn geometries in map pixels', () => {
    const point = worldObject(1, 'spawn', { kind: 'point', x: 10, y: 20 });
    const rectangle = worldObject(2, 'spawn', { kind: 'rectangle', x: 10, y: 20, width: 6, height: 8 });
    const tile = worldObject(3, 'spawn', {
      kind: 'tile',
      x: 10,
      y: 20,
      width: 6,
      height: 8,
      assetId: 'building.house.small',
      transform: { flipHorizontal: false, flipVertical: false, flipDiagonal: false },
    });

    expect(communitySpawnPoint(mapWithLayers(4, 4, [objectLayer([point, rectangle, tile])]))).toEqual({ x: 10, y: 20 });
    expect(communitySpawnPoint(mapWithLayers(4, 4, [objectLayer([rectangle])]))).toEqual({ x: 13, y: 24 });
    expect(communitySpawnPoint(mapWithLayers(4, 4, [objectLayer([tile])]))).toEqual({ x: 13, y: 28 });
  });

  it('uses the map center when no Tiled spawn marker exists', () => {
    const map = mapWithLayers(4, 2, [], { x: 5, y: 7 });

    expect(communitySpawnPoint(map)).toEqual({ x: 25, y: 17 });
  });

  it('seeds distinct nearest walkable tile centers and is deterministic for the same seed', () => {
    const blockedSpawnCell = worldObject(1, 'collision', {
      kind: 'rectangle', x: 10, y: 10, width: 10, height: 10,
    });
    const spawn = worldObject(2, 'spawn', { kind: 'point', x: 15, y: 15 });
    const map = mapWithLayers(4, 4, [objectLayer([blockedSpawnCell, spawn])]);

    const first = createCommunityResidentSimulation(map, residentIds, 2026);
    const second = createCommunityResidentSimulation(map, residentIds, 2026);

    expect(first).toEqual(second);
    expect(first.state.residents.map(({ position }) => position)).toEqual([
      { x: 15, y: 5 },
      { x: 5, y: 15 },
      { x: 25, y: 15 },
    ]);
    expect(new Set(first.state.residents.map(({ position }) => `${position.x},${position.y}`)).size).toBe(3);
    expect(first.state.residents.every(({ position }) => {
      const column = Math.floor(position.x / 10);
      const row = Math.floor(position.y / 10);
      return first.context.navigationGrid.blocked[row * 4 + column] === false;
    })).toBe(true);
  });

  it('spreads larger initial communities across the walkable map', () => {
    const ids = Array.from({ length: 10 }, (_, index) => `resident-${index}` as ResidentId);
    const simulation = createCommunityResidentSimulation(mapWithLayers(30, 48), ids, 2026);
    const positions = simulation.state.residents.map(({ position }) => position);
    const xCoordinates = positions.map(({ x }) => x);
    const yCoordinates = positions.map(({ y }) => y);

    expect(new Set(positions.map(({ x, y }) => `${x},${y}`)).size).toBe(ids.length);
    expect(Math.max(...xCoordinates) - Math.min(...xCoordinates)).toBeGreaterThan(40);
    expect(Math.max(...yCoordinates) - Math.min(...yCoordinates)).toBeGreaterThan(40);
    expect(positions.every(({ x, y }) => x >= 30 && x <= 270 && y >= 30 && y <= 450)).toBe(true);
  });

  it('reassigns 120 prior Premium positions to unique walkable tiles after switching to a smaller map', () => {
    const ids = Array.from({ length: 120 }, (_, index) => `evaluation-resident-${String(index + 1).padStart(3, '0')}` as ResidentId);
    const premiumMap = mapWithLayers(30, 48);
    const basicMap = mapWithLayers(20, 40);
    const premium = createCommunityResidentSimulation(premiumMap, ids, 2026);
    const priorPositions = new Map(premium.state.residents.map(({ id, position }) => [id, position] as const));

    const remapped = createCommunityResidentSimulation(basicMap, ids, 2026, priorPositions);
    const positions = remapped.state.residents.map(({ position }) => position);

    expect(remapped.state.residents).toHaveLength(120);
    expect(new Set(positions.map(({ x, y }) => `${x},${y}`)).size).toBe(120);
    expect(positions.every(({ x, y }) => x >= 0 && x < 200 && y >= 0 && y < 400)).toBe(true);
    expect(positions.every(({ x, y }) => {
      const column = Math.floor(x / 10);
      const row = Math.floor(y / 10);
      return remapped.context.navigationGrid.blocked[row * 20 + column] === false;
    })).toBe(true);
  });

  it('preserves unique same-map positions and gives a scene return Resident priority on a colliding tile', () => {
    const map = mapWithLayers(4, 4);
    const ids: readonly ResidentId[] = ['resident-one', 'return-resident'];
    const priorPositions = new Map<ResidentId, { x: number; y: number }>([
      ['resident-one', { x: 15, y: 15 }],
      ['return-resident', { x: 25, y: 25 }],
    ]);
    const sameMap = createCommunityResidentSimulation(map, ids, 2026, priorPositions);

    expect(sameMap.state.residents.map(({ position }) => position)).toEqual([
      { x: 15, y: 15 },
      { x: 25, y: 25 },
    ]);

    const collidingPositions = new Map<ResidentId, { x: number; y: number }>([
      ['resident-one', { x: 15, y: 15 }],
      ['return-resident', { x: 15, y: 15 }],
    ]);
    const remapped = createCommunityResidentSimulation(
      map,
      ids,
      2026,
      collidingPositions,
      ['return-resident'],
    );
    const positionsById = new Map(remapped.state.residents.map(({ id, position }) => [id, position] as const));

    expect(positionsById.get('return-resident')).toEqual({ x: 15, y: 15 });
    expect(positionsById.get('resident-one')).not.toEqual({ x: 15, y: 15 });
    expect(new Set(remapped.state.residents.map(({ position }) => `${position.x},${position.y}`)).size).toBe(2);
  });

  it('returns no residents when every map cell is blocked', () => {
    const blockedMap = mapWithLayers(2, 2, [objectLayer([
      worldObject(1, 'collision', { kind: 'rectangle', x: 0, y: 0, width: 20, height: 20 }),
      worldObject(2, 'spawn', { kind: 'point', x: 5, y: 5 }),
    ])]);

    const simulation = createCommunityResidentSimulation(blockedMap, residentIds, 7);

    expect(simulation.context.walkableDestinations).toEqual([]);
    expect(simulation.state.residents).toEqual([]);
  });

  it('keeps the simulation snapshot limited to fictional movement data', () => {
    const simulation = createCommunityResidentSimulation(
      mapWithLayers(2, 2),
      ['fictional-resident-1'],
      11,
    );
    const resident = simulation.state.residents[0];

    expect(resident).toBeDefined();
    expect(Object.keys(resident ?? {}).sort()).toEqual([
      'behavior',
      'behaviorProfile',
      'direction',
      'id',
      'position',
    ]);
    expect(JSON.stringify(simulation.state)).not.toMatch(/credential|password|accountId|familyId|vault|serviceName/i);
  });
});
