import { describe, expect, it } from '@jest/globals';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';
import {
  sceneDestinationForEntrance,
  sceneEntranceAtPoint,
  sceneSpawnPoint,
} from '../../src/engine/world/sceneNavigation';

const map = loadTiledMap({
  orientation: 'orthogonal',
  infinite: false,
  width: 4,
  height: 4,
  tilewidth: 16,
  tileheight: 16,
  name: 'scene-navigation-test',
  layers: [{
    id: 1,
    name: 'Entrances and spawns',
    type: 'objectgroup',
    visible: true,
    objects: [
      {
        id: 1,
        class: 'entrance',
        name: 'home-door',
        x: 24,
        y: 24,
        point: true,
        properties: [
          { name: 'targetSceneId', type: 'string', value: 'interior.shared-home' },
          { name: 'targetSpawnId', type: 'string', value: 'front-door' },
        ],
      },
      {
        id: 2,
        class: 'entrance',
        name: 'return-door',
        x: 48,
        y: 48,
        width: 16,
        height: 16,
        properties: [
          { name: 'targetSceneId', type: 'string', value: 'premium-community' },
          { name: 'targetSpawnId', type: 'string', value: 'home-approach' },
        ],
      },
      {
        id: 3,
        class: 'spawn',
        name: 'Front door spawn',
        x: 32,
        y: 16,
        point: true,
        properties: [{ name: 'spawnId', type: 'string', value: 'front-door' }],
      },
    ],
  }],
  tilesets: [],
});

describe('scene navigation', () => {
  it('resolves a display-safe scene and named spawn from an entrance', () => {
    const objectLayer = map.layers[0];
    const entrance = objectLayer?.kind === 'object' ? objectLayer.objects[0] : undefined;

    expect(entrance && sceneDestinationForEntrance(entrance)).toEqual({
      sceneId: 'interior.shared-home',
      spawnId: 'front-door',
    });
  });

  it('finds point and rectangle entrances at world coordinates', () => {
    expect(sceneEntranceAtPoint(map, { x: 36, y: 24 })?.name).toBe('home-door');
    expect(sceneEntranceAtPoint(map, { x: 56, y: 56 })?.name).toBe('return-door');
    expect(sceneEntranceAtPoint(map, { x: 112, y: 112 })).toBeUndefined();
  });

  it('resolves only an explicitly named spawn point', () => {
    expect(sceneSpawnPoint(map, 'front-door')).toEqual({ x: 32, y: 16 });
    expect(sceneSpawnPoint(map, 'missing')).toBeUndefined();
  });
});
