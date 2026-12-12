import { describe, expect, it } from '@jest/globals';
import town from '../../assets/maps/premium-community.json';
import home from '../../assets/maps/interiors/shared-home.json';
import selection from '../../scripts/assets/limezu-selection.json';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';
import { ENVIRONMENT_ANIMATIONS } from '../../src/engine/animation/environmentAnimations';
import { createCommunityResidentSimulation } from '../../src/engine/simulation/communityResidents';
import { simulateResidents } from '../../src/engine/simulation/simulateResidents';
import { chooseVisit } from '../../src/engine/simulation/townLife';

describe('expanded community', () => {
  const map = loadTiledMap(town);
  const ids = Array.from({ length: 120 }, (_, i) => 'resident-' + i);
  const { state, context } = createCommunityResidentSimulation(map, ids, 42);

  it('matches every ambient placement to the private selection, including no-art checkouts', () => {
    const assets = new Map(selection.assets.map(a => [a.id, a.dimensions]));
    const used = new Set<string>();
    for (const scene of [map, loadTiledMap(home)]) {
      for (const layer of scene.layers) {
        if (layer.kind !== 'object') continue;
        for (const { properties, geometry } of layer.objects) {
          if (geometry.kind === 'tile') expect(assets.has(geometry.assetId)).toBe(true);
          if (typeof properties.animationId !== 'string' || geometry.kind === 'point') continue;
          const animation = ENVIRONMENT_ANIMATIONS[properties.animationId]!;
          const sheet = assets.get(animation.assetId)!;
          expect(animation.frames.every(f => f.width === geometry.width && f.height === geometry.height
            && f.x + f.width <= sheet.width && f.y + f.height <= sheet.height)).toBe(true);
          used.add(animation.assetId);
        }
      }
    }
    expect(used.size).toBeGreaterThanOrEqual(20);
  });

  it('keeps short errands local while allowing an explicit trip to a distant performance', () => {
    const life = context.life!;
    const stage = life.places.find(p => p.object.properties.role === 'dj')!;
    const person = state.residents[0]!;
    const visit = chooseVisit(life, person.id, 0, 0, 0.5, new Set(), undefined, person.position)!;
    expect(Math.abs(visit.destination.x - person.position.x) + Math.abs(visit.destination.y - person.position.y))
      .toBeLessThanOrEqual(320);
    const trip = chooseVisit(life, person.id, 0, 0, 0.5, new Set(), stage.object.id, person.position);
    expect(trip?.activity).toBe('dance');
    expect(stage.spots).toContainEqual(trip?.destination);
  });

  it('spreads the dense fixture and keeps motion inside walkable cells', () => {
    const { navigationGrid: grid } = context;
    const cell = (p: { x: number; y: number }) => Math.floor(p.y / 16) * grid.columns + Math.floor(p.x / 16);
    expect(new Set(state.residents.map(r => cell(r.position))).size).toBe(120);
    let current = state;
    for (let i = 0; i < 180; i++) {
      current = simulateResidents(context, current, 100);
      expect(current.residents.every(r => grid.blocked[cell(r.position)] === false)).toBe(true);
    }
    expect(current.residents.some(r => r.behavior.kind === 'walking')).toBe(true);
  });
});
