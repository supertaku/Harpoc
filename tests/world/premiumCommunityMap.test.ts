import { describe, expect, it } from '@jest/globals';
import premiumCommunityFixture from '../../assets/maps/premium-community.json';
import type { WorldMap, WorldObjectLayer, WorldTileLayer } from '../../src/contracts/world-map';
import { createNavigationGrid, findPath } from '../../src/engine/pathfinding/navigationGrid';
import { chooseSummonPosition } from '../../src/engine/simulation/summonPosition';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';

function objectLayer(map: WorldMap, name: string): WorldObjectLayer {
  const layer = map.layers.find((candidate) => candidate.kind === 'object' && candidate.name === name);
  if (!layer || layer.kind !== 'object') throw new Error(`Expected object layer ${name}.`);
  return layer;
}

function tileLayer(map: WorldMap, name: string): WorldTileLayer {
  const layer = map.layers.find((candidate) => candidate.kind === 'tile' && candidate.name === name);
  if (!layer || layer.kind !== 'tile') throw new Error(`Expected tile layer ${name}.`);
  return layer;
}

function mapAssetIds(map: WorldMap): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const layer of map.layers) {
    if (layer.kind === 'tile') {
      for (const cell of layer.cells) if (cell) ids.add(cell.assetId);
      continue;
    }
    for (const object of layer.objects) {
      if (object.geometry.kind === 'tile') ids.add(object.geometry.assetId);
    }
  }
  return ids;
}

function isWalkable(grid: ReturnType<typeof createNavigationGrid>, point: { x: number; y: number }): boolean {
  const column = Math.floor((point.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((point.y - grid.origin.y) / grid.tileSize.y);
  return column >= 0 && column < grid.columns
    && row >= 0 && row < grid.rows
    && grid.blocked[row * grid.columns + column] === false;
}

describe('premium community Tiled map', () => {
  const map = loadTiledMap(premiumCommunityFixture);

  it('loads the finite 120 by 165 neighborhood with ordered terrain layers', () => {
    expect(map).toMatchObject({
      id: 'premium-community',
      columns: 120,
      rows: 165,
      tileSize: { x: 16, y: 16 },
      bounds: { x: 0, y: 0, width: 1920, height: 2640 },
    });
    expect(map.layers.map(({ name }) => name)).toEqual([
      'Ground',
      'Market streets',
      'Sidewalks and approaches',
      'Central plaza',
      'Zones and navigation',
      'Pedestrian crossings',
      'Depth-sorted neighborhood objects',
    ]);
  });

  it('uses the selected semantic neighborhood assets and connects perpendicular streets', () => {
    expect([...mapAssetIds(map)]).toEqual(expect.arrayContaining([
      'terrain.grass.default',
      'terrain.path.stone',
      'terrain.road.asphalt',
      'terrain.road.crosswalk',
      'building.house.small',
      'building.house.modern',
      'prop.tree.oak',
      'prop.bench.wood',
      'prop.fountain.static',
      'prop.streetlamp.city',
    ]));

    const roads = tileLayer(map, 'Market streets');
    expect(roads.cells.filter((cell) => cell?.assetId === 'terrain.road.asphalt')).toHaveLength(1464);

    const crossings = objectLayer(map, 'Pedestrian crossings').objects;
    expect(crossings.filter(({ className }) => className === 'crossing')).toHaveLength(60);
    expect(crossings[0]?.geometry).toMatchObject({ kind: 'tile', transform: { flipDiagonal: true } });
    expect(crossings[32]?.geometry).toMatchObject({ kind: 'tile', transform: { flipDiagonal: false } });
  });

  it('keeps entrances reachable, return spawn IDs stable, and traffic lanes blocked', () => {
    const zones = objectLayer(map, 'Zones and navigation');
    const communitySpawn = zones.objects.find(({ name }) => name === 'Plaza center spawn');
    if (!communitySpawn || communitySpawn.geometry.kind !== 'point') {
      throw new Error('Expected a point for the community spawn.');
    }

    const grid = createNavigationGrid(map);
    const blockedCount = grid.blocked.filter(Boolean).length;
    expect(blockedCount).toBeGreaterThan(600);
    expect(blockedCount).toBeLessThan(map.columns * map.rows / 2);

    const entrances = zones.objects.filter(({ className }) => className === 'entrance');
    const spawns = zones.objects.filter(({ className }) => className === 'spawn');
    const spawnIds = new Set(spawns.map(({ properties }) => properties.spawnId));
    expect(entrances).toHaveLength(2);
    const streets = tileLayer(map, 'Market streets');
    const crossings = objectLayer(map, 'Pedestrian crossings').objects;
    const safe = new Set<number>();
    for (const { geometry: g } of crossings) {
      if (g.kind !== 'tile') throw new Error('Missing crossing sprite');
      const index = g.y / 16 * grid.columns + g.x / 16;
      for (const offset of [0, 1, grid.columns, grid.columns + 1]) {
        expect(grid.blocked[index + offset]).toBe(false);
        safe.add(index + offset);
      }
    }
    expect(streets.cells.every((cell, i) => !cell || grid.blocked[i] || safe.has(i))).toBe(true);

    for (const entrance of entrances) {
      if (entrance.geometry.kind !== 'point') throw new Error('Expected a point entrance.');
      expect(isWalkable(grid, entrance.geometry)).toBe(true);
      expect(findPath(grid, communitySpawn.geometry, entrance.geometry)).not.toBeNull();
      expect(entrance.properties.targetSceneId).toBe('interior.shared-home');
      expect(entrance.properties.targetSpawnId).toBe('front-door');
      expect(spawnIds.has(entrance.properties.returnSpawnId)).toBe(true);
    }
  });

  it('keeps a free central plaza candidate available for resident summoning', () => {
    const grid = createNavigationGrid(map);
    const position = chooseSummonPosition(map, grid, 'demo-resident-home', []);

    expect(position).not.toBeNull();
    if (!position) return;
    expect(position.x).toBeGreaterThanOrEqual(848);
    expect(position.x).toBeLessThan(1072);
    expect(position.y).toBeGreaterThanOrEqual(1056);
    expect(position.y).toBeLessThan(1184);
    expect(isWalkable(grid, position)).toBe(true);
  });
});
