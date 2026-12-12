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
