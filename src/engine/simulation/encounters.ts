import type { SimulatedResident } from './types';
import type { NavigationGrid } from '../pathfinding/navigationGrid';

/** Pair nearby neighbors at most once per check, then leave both a quiet interval. */
export function greetNeighbors(people: SimulatedResident[], grid: NavigationGrid, now: number) {
  const nearby = new Map<number, number[]>();
  const columns = Math.ceil(grid.columns / 2) + 2;
  const eligible = (person: SimulatedResident) =>
    (!person.exchange || now - person.exchange.start > 11500)
    && (person.behavior.kind === 'walking' ||
      (!person.behavior.passage && !person.behavior.requested && person.behavior.remainingMs > 1300));
  for (let i = 0; i < people.length; i++) {
    const a = people[i]!;
    if (!eligible(a)) continue;
    const col = Math.floor((a.position.x - grid.origin.x) / grid.tileSize.x);
    const row = Math.floor((a.position.y - grid.origin.y) / grid.tileSize.y);
    const key = Math.floor(row / 2) * columns + Math.floor(col / 2);
    let paired = false;
    for (let y = -1; y <= 1 && !paired; y++) {
      for (let x = -1; x <= 1 && !paired; x++) {
        const bucket = nearby.get(key + y * columns + x);
        if (!bucket) continue;
        for (const j of bucket) {
          const b = people[j]!;
          const dx = b.position.x - a.position.x;
          const dy = b.position.y - a.position.y;
          if (!eligible(b) || Math.abs(dx) < 10 || Math.abs(dx) > 32 || Math.abs(dy) > 16) continue;
          if (grid.blocked[row * grid.columns + col + Math.sign(dx)]) continue;
          const bothIdle = a.behavior.kind === 'idle' && b.behavior.kind === 'idle';
          const dancing = (a.behavior.kind === 'idle' && a.behavior.activity === 'dance')
            || (b.behavior.kind === 'idle' && b.behavior.activity === 'dance');
          const kind = !bothIdle ? 'wave' : dancing ? 'dance'
            : (i + j + Math.floor(now / 12000)) % 3 ? 'chat' : 'delight';
          const react = (person: SimulatedResident, reply: boolean): SimulatedResident => ({
            ...person,
            direction: bothIdle ? ((dx > 0) !== reply ? 'east' : 'west') : person.direction,
            exchange: { start: now, kind, reply },
          });
          people[i] = react(a, false);
          people[j] = react(b, true);
          paired = true;
          break;
        }
      }
    }
    if (!paired) {
      const bucket = nearby.get(key);
      if (bucket) bucket.push(i);
      else nearby.set(key, [i]);
    }
  }
}
