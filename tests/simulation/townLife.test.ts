import { describe, expect, it } from '@jest/globals';
import town from '../../assets/maps/premium-community.json';
import { loadTiledMap } from '../../src/engine/world/tiledMapLoader';
import { findPath } from '../../src/engine/pathfinding/navigationGrid';
import { createCommunityResidentSimulation, communitySpawnPoint } from '../../src/engine/simulation/communityResidents';
import { simulateResidents, relocateResident } from '../../src/engine/simulation/simulateResidents';
import { chooseVisit, destinationAt } from '../../src/engine/simulation/townLife';

const map = loadTiledMap(town);
const members = ['a', 'b', 'c', 'd'];
const { context, state } = createCommunityResidentSimulation(map, members, 42, new Map(), [], new Map(members.map(id => [id, 0])));
const life = context.life!;

describe('market square', () => {
  it('routes from the plaza to every designated stopping point', () => {
    expect(life.places.length).toBeGreaterThan(20);
    for (const place of life.places) {
      for (const spot of place.spots) {
        expect(findPath(context.navigationGrid, communitySpawnPoint(map), spot)).not.toBeNull();
      }
    }
  });

  it('holds separate places for a gathering and prioritizes a tapped destination', () => {
    const reserved = new Set<number>();
    const visits = members.map((id, i) => chooseVisit(life, id, i, 2000, i / 4, reserved));
    expect(reserved.size).toBe(4);
    expect(visits.every(v => v?.activity === 'chat')).toBe(true);
    const cartId = destinationAt(map, { x: 352, y: 395 });
    const cart = life.places.find(p => p.object.id === cartId);
    expect(cart?.activity).toBe('shop');
    expect(chooseVisit(life, 'a', 0, 2000, 0, reserved, cart!.object.id)?.activity).toBe('shop');
  });

  it('reaches the meeting and interrupts a routine after a drop', () => {
    let current = state;
    for (let i = 0; i < 185; i++) current = simulateResidents(context, current, 100);
    expect(current.residents.filter(r => r.behavior.kind === 'idle' && r.behavior.activity === 'chat').length).toBeGreaterThan(1);
    const next = relocateResident(current, 'a', communitySpawnPoint(map));
    expect(next.residents[0]?.behavior).toMatchObject({ kind: 'idle', activity: 'wave' });
    expect(next.residents[1]).toBe(current.residents[1]);
  });
});
