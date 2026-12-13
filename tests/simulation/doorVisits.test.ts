import { describe, expect, it } from '@jest/globals';
import town from '../../assets/maps/premium-community.json';
import selection from '../../scripts/assets/limezu-selection.json';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';
import { createCommunityResidentSimulation, communitySpawnPoint } from '../../src/engine/simulation/communityResidents';
import { chooseVisit } from '../../src/engine/simulation/townLife';
import { passageDuration, passagePose } from '../../src/engine/simulation/doorway';
import { findPath } from '../../src/engine/pathfinding/navigationGrid';
import { simulateResidents, relocateResident } from '../../src/engine/simulation/simulateResidents';
import { residentGesture } from '../../src/engine/renderer/residentGestures';
import { greetNeighbors } from '../../src/engine/simulation/encounters';
import { outerDistrict } from '../../src/engine/world/townDistricts';
import { sceneEntranceAtPoint } from '../../src/engine/world/sceneNavigation';
import { walkableTileCenter } from '../../src/engine/interaction/residentInteraction';

const map = loadTiledMap(town);
const { context, state } = createCommunityResidentSimulation(map, ['one', 'two'], 3);
const life = context.life!;
const doors = life.places.filter(p => p.door);
const home = doors.find(p => p.door?.returnSpawn === 'north-home-return')!;
const plaza = communitySpawnPoint(map);

describe('thresholds and day trips', () => {
  it('keeps every doorstep reachable without routing through another door', () => {
    expect(doors).toHaveLength(19);
    expect(context.doorCells?.size).toBe(doors.length);
    for (const { door, spots } of doors) {
      expect(spots).toEqual([door!.approach]);
      const sheet = selection.assets.find(a => a.id === door!.assetId)!;
      expect(sheet.dimensions.width % 14).toBe(0);
      expect(Math.abs(door!.approach.x - door!.sill.x)).toBeLessThanOrEqual(8);
      expect(door!.sill.y).toBeLessThan(door!.approach.y);
      expect(walkableTileCenter(context.navigationGrid, door!.approach)).toBeNull();
      if (door!.returnSpawn) {
        const point = { x: door!.sill.x, y: door!.sill.y - 12 };
        expect(sceneEntranceAtPoint(map, point)?.properties.returnSpawnId).toBe(door!.returnSpawn);
      }
      const route = findPath(context.navigationGrid, plaza, door!.approach, context.doorCells);
      expect(route?.at(-1)).toEqual(door!.approach);
      const reserved = new Set<number>();
      expect(chooseVisit(life, 'one', 0, 0, .5, reserved, door!.objectId)?.door).toBe(door);
      expect(chooseVisit(life, 'two', 1, 0, .5, reserved, door!.objectId)).toBeUndefined();
    }
  });

  it('opens before movement, closes during a visit, and reopens on exit', () => {
    const door = home.door!;
    const leg = passageDuration(door);
    const duration = leg * 2 + 3000;
    const pose = (elapsed: number) => passagePose({ door, duration, mode: 'visit' }, duration - elapsed);
    expect(pose(0)).toMatchObject({ frame: 0, moving: false, position: door.approach });
    expect(pose(400)).toMatchObject({ frame: 5, moving: false });
    expect(pose(leg / 2)).toMatchObject({ moving: true, frame: 7, leaving: false });
    expect(pose(leg + 900)).toMatchObject({ opacity: 0, frame: 13 });
    expect(pose(duration - leg / 2)).toMatchObject({ moving: true, frame: 7, leaving: true });
    expect(pose(duration)).toMatchObject({ position: door.approach, frame: 13, opacity: 1 });
  });

  it('handles an arrival already on the doorstep and clears the passage on summon', () => {
    const resident = { ...state.residents[0]!, position: home.door!.approach,
      behavior: { kind: 'idle' as const, remainingMs: 0, requested: home.object.id } };
    const arrived = simulateResidents(context, { ...state, residents: [resident] }, 50);
    expect(arrived.residents[0]!.behavior).toMatchObject({ passage: { mode: 'visit' } });
    expect(relocateResident(arrived, 'one', plaza).residents[0]?.behavior).not.toHaveProperty('passage');
  });

  it.each([12, 13, 14, 15])('connects a visit in outer area %i to town in both directions', district => {
    const target = life.places.flatMap(p => p.spots).find(p => outerDistrict(p) === district)!;
    expect(target).toBeDefined();
    for (const [from, to] of [[plaza, target], [target, plaza]] as const) {
      expect(findPath(context.navigationGrid, from, to, context.doorCells)?.at(-1)).toEqual(to);
    }
  });

  it('pairs neighbors once, then staggers the reply and respects the cooldown', () => {
    const people = state.residents.map((r, i) => ({
      ...r, position: { x: plaza.x + i * 16, y: plaza.y }, behavior: { kind: 'idle' as const, remainingMs: 5000 },
    }));
    greetNeighbors(people, context.navigationGrid, 500);
    expect(people.map(r => residentGesture(r, 700).reaction).filter(Boolean)).toHaveLength(1);
    expect(people.map(r => residentGesture(r, 1300).reaction).filter(Boolean)).toHaveLength(2);
    greetNeighbors(people, context.navigationGrid, 3000);
    expect(people.map(r => residentGesture(r, 3100).reaction).filter(Boolean)).toHaveLength(0);
  });
});
