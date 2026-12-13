import { describe, expect, it } from '@jest/globals';
import town from '../../assets/maps/premium-community.json';
import home from '../../assets/maps/interiors/shared-home.json';
import selection from '../../scripts/assets/limezu-selection.json';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';
import { ENVIRONMENT_ANIMATIONS } from '../../src/engine/animation/environmentAnimations';
import { createCommunityResidentSimulation } from '../../src/engine/simulation/communityResidents';
import { simulateResidents } from '../../src/engine/simulation/simulateResidents';
import { chooseVisit } from '../../src/engine/simulation/townLife';
import { residentGesture } from '../../src/engine/renderer/residentGestures';
import { outerDistrict } from '../../src/engine/world/townDistricts';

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

  it('uses each building facade once', () => {
    const facades = map.layers.flatMap(layer => layer.kind === 'object'
      ? layer.objects.flatMap(o => o.className === 'building' && o.geometry.kind === 'tile' ? [o.geometry.assetId] : [])
      : []);
    expect(facades).toHaveLength(36);
    expect(new Set(facades).size).toBe(facades.length);
  });

  it('reserves entrances exclusively while neighbors travel across all four boundaries', () => {
    const groups = new Map(ids.map((id, i) => [id, Math.floor(i / 4)]));
    const town = createCommunityResidentSimulation(map, ids, 0x48415250, new Map(), [], groups);
    let current = town.state;
    const entered = new Set<number>();
    const visited = new Set<number>();
    const poses = new Set<string>();
    for (let step = 0; step < 1800; step++) {
      const previous = current;
      current = simulateResidents(town.context, current, 100);
      const busy = new Set<number>();
      current.residents.forEach((resident, index) => {
        const { behavior, position } = resident;
        const door = behavior.kind === 'walking' ? behavior.visit?.door : behavior.passage?.door;
        if (door) {
          if (busy.has(door.objectId)) throw new Error('Door shared on step ' + step);
          busy.add(door.objectId);
          if (behavior.kind === 'idle') visited.add(door.objectId);
        }
        const district = outerDistrict(position);
        if (district !== undefined && outerDistrict(previous.residents[index]!.position) !== district) entered.add(district);
        const { pose } = residentGesture(resident, current.elapsed!);
        if (pose) poses.add(pose);
      });
    }
    expect(entered).toEqual(new Set([12, 13, 14, 15]));
    expect(visited.size).toBe(17); // The remaining two are player-controlled shared-home entrances.
    expect([...poses]).toEqual(expect.arrayContaining(['wave', 'sit', 'book', 'phone', 'peek', 'nod', 'sway']));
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
