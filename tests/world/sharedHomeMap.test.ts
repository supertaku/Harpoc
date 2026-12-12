import { describe, expect, it } from '@jest/globals';
import sharedHomeFixture from '../../assets/maps/interiors/shared-home.json';
import type { ResidentRenderData } from '../../src/contracts/resident-rendering';
import type { WorldMap, WorldObject, WorldObjectLayer, WorldTileLayer } from '../../src/contracts/world-map';
import { createNavigationGrid, findPath } from '../../src/engine/pathfinding/navigationGrid';
import { createSceneDrawPlan } from '../../src/engine/renderer/drawPlan';
import { sceneDestinationForEntrance, sceneSpawnPoint } from '../../src/engine/world/sceneNavigation';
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

function namedObject(map: WorldMap, name: string): WorldObject {
  for (const layer of map.layers) {
    if (layer.kind !== 'object') continue;
    const object = layer.objects.find((candidate) => candidate.name === name);
    if (object) return object;
  }
  throw new Error(`Expected map object ${name}.`);
}

function isWalkable(grid: ReturnType<typeof createNavigationGrid>, point: { x: number; y: number }): boolean {
  const column = Math.floor((point.x - grid.origin.x) / grid.tileSize.x);
  const row = Math.floor((point.y - grid.origin.y) / grid.tileSize.y);
  return column >= 0 && column < grid.columns
    && row >= 0 && row < grid.rows
    && grid.blocked[row * grid.columns + column] === false;
}

const map = loadTiledMap(sharedHomeFixture);

describe('shared home Tiled map', () => {
  it('loads a finite 14 by 12 room with 16-pixel cells and ordered layers', () => {
    expect(map).toMatchObject({
      id: 'interior.shared-home',
      columns: 14,
      rows: 12,
      tileSize: { x: 16, y: 16 },
      bounds: { x: 0, y: 0, width: 224, height: 192 },
    });
    expect(map.layers.map(({ name }) => name)).toEqual([
      'Ground',
      'Walls',
      'Depth-sorted furnishings',
      'Scene markers and collision',
    ]);

    const ground = tileLayer(map, 'Ground');
    expect(ground.cells).toHaveLength(14 * 12);
    expect(ground.cells.every((cell) => cell?.assetId === 'terrain.interior.floor.wood')).toBe(true);
  });

  it('uses the mapped interior assets with wall tiles around one open doorway', () => {
    expect([...mapAssetIds(map)]).toEqual(expect.arrayContaining([
      'terrain.interior.floor.wood',
      'terrain.interior.wall.walnut',
      'interior.door.entry.wood',
      'furniture.bed.double.blue',
      'furniture.seat.lounge.warm',
      'furniture.plant.potted',
      'furniture.lamp.floor.blue',
    ]));

    const walls = tileLayer(map, 'Walls');
    expect(walls.cells.filter((cell) => cell?.assetId === 'terrain.interior.wall.walnut')).toHaveLength(47);
    expect(walls.cells[11 * map.columns + 7]).toBeNull();

    const furnishings = objectLayer(map, 'Depth-sorted furnishings');
    expect(furnishings.objects.filter(({ geometry }) => geometry.kind === 'tile')).toHaveLength(17);
    expect(namedObject(map, 'Blue double bed').geometry).toMatchObject({
      kind: 'tile',
      assetId: 'furniture.bed.double.blue',
      x: 32,
      y: 32,
      width: 32,
      height: 48,
    });
  });

  it('provides the named front-door spawn and exterior return destination', () => {
    const entrance = namedObject(map, 'Front door entrance');
    expect(entrance).toMatchObject({ className: 'entrance', geometry: { kind: 'point', x: 120, y: 176 } });
    expect(sceneDestinationForEntrance(entrance)).toEqual({
      sceneId: 'premium-community',
      spawnId: 'north-home-return',
    });

    const spawn = namedObject(map, 'Front-door spawn');
    expect(spawn).toMatchObject({ className: 'spawn', geometry: { kind: 'point', x: 120, y: 160 } });
    expect(spawn.properties.spawnId).toBe('front-door');
    expect(sceneSpawnPoint(map, 'front-door')).toEqual({ x: 120, y: 160 });
  });

  it('places the semantic wall-candle animation in the premium home', () => {
    const candle = namedObject(map, 'Wall candle');
    expect(candle).toMatchObject({
      className: 'environment-animation',
      geometry: { kind: 'rectangle', x: 104, y: 0, width: 16, height: 32 },
      properties: { animationId: 'environment.wall-candle' },
    });
    expect(createSceneDrawPlan(map.layers, []).worldCommands.some((command) =>
      command.kind === 'object' && command.object.id === candle.id)).toBe(true);
  });

  it('keeps the doorway and center connected around explicit sparse collision footprints', () => {
    const grid = createNavigationGrid(map);
    const spawn = sceneSpawnPoint(map, 'front-door');
    const center = { x: 112, y: 96 };
    if (!spawn) throw new Error('Expected the front-door spawn point.');

    expect(grid.blocked.filter(Boolean).length).toBeLessThan(map.columns * map.rows / 2);
    expect(isWalkable(grid, { x: 120, y: 184 })).toBe(true);
    expect(isWalkable(grid, spawn)).toBe(true);
    expect(isWalkable(grid, center)).toBe(true);
    expect(isWalkable(grid, { x: 8, y: 8 })).toBe(false);
    expect(isWalkable(grid, { x: 48, y: 72 })).toBe(false);
    expect(isWalkable(grid, { x: 184, y: 120 })).toBe(false);
    expect(findPath(grid, spawn, center)).not.toBeNull();

    const collisions = objectLayer(map, 'Scene markers and collision').objects
      .filter(({ className }) => className === 'collision');
    expect(collisions.length).toBeGreaterThanOrEqual(5);
    expect(collisions.every(({ geometry }) => geometry.kind === 'rectangle')).toBe(true);
  });

  it('depth-sorts bottom-anchored furniture with a resident by base Y', () => {
    const resident: ResidentRenderData = {
      id: 'fictional-resident',
      appearanceId: 'fictional-appearance',
      appearance: {
        id: 'fictional-appearance',
        bodyAssetId: 'character.body.standard',
        topAssetId: 'character.top.casual',
        pantsAssetId: 'character.pants.jeans',
        footwearAssetId: 'character.footwear.sneakers',
      },
      position: { x: 112, y: 96 },
      badgeLabel: 'Fictional library',
    };

    const plan = createSceneDrawPlan(map.layers, [resident]);
    expect(plan.worldCommands.map((command) => command.kind === 'resident'
      ? 'resident'
      : command.object.name)).toEqual([
      'Wall candle', 'lights', 'books', 'books', 'vanity', 'cupboard', 'desk',
      'Blue double bed',
      'Potted plant',
      'clockcase', 'resident', 'fern', 'tea',
      'Lounge seat', 'cat',
      'Blue floor lamp', 'stove', 'broom', 'tulips', 'aquarium',
      'Wood entry door',
    ]);
  });
});
