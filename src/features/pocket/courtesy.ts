import type { Vector2 } from '../../contracts/world';
import type { SocialParty, SocialPerson } from './social';
import type { Piece } from './scenery';

export type Stroller = SocialPerson & { seated?: boolean; yielding?: boolean };
const pad = { x: 0.5, y: 0.51 };

export function restEnd({ lane, seed }: SocialParty, places: Piece[]) {
  let best = Infinity,
    end = seed % 2;
  for (const [id, x, y] of places) {
    if (
      !id.startsWith('building.') &&
      !id.startsWith('furniture.') &&
      !['prop.bench.wood', 'seats', 'chair', 'picnic', 'stand', 'kiosk'].includes(id)
    )
      continue;
    for (const [index, p] of [lane.a, lane.b].entries()) {
      const cost = Math.hypot(p.x - x / 100, (p.y - y / 100) * 2);
      if (cost < best) {
        end = index;
        best = cost;
      }
    }
  }
  return end;
}

// A lane is a straight line of walkable cells. Move along it toward a clear
// endpoint instead of pushing people sideways through walls or water.
export function giveSpace(
  party: SocialParty,
  group: SocialPerson[],
  prior: ReadonlyMap<number, Stroller>,
  residents: Vector2[],
  w: number,
  h: number,
  size: number,
  tick: number,
  resting: boolean,
  end: number,
  still: boolean,
  arriving: boolean,
): Stroller[] {
  if (!group.length) return [];
  const { a, b } = party.lane;
  const vertical = a.y !== b.y;
  const length = Math.hypot((b.x - a.x) * w, (b.y - a.y) * h);
  if (!length) return group;
  const distance = (p: Vector2) => (vertical ? (p.y - a.y) * h : (p.x - a.x) * w);
  const point = (d: number) => ({ x: a.x + ((b.x - a.x) * d) / length, y: a.y + ((b.y - a.y) * d) / length });
  const gap = Math.min(size * 0.49, (length * 0.88) / Math.max(1, group.length - 1));
  const run = length - gap * (group.length - 1);
  const shift = (tick + party.seed) % 200;
  const strolling = party.seed % 3 === 0;
  const rest = end ? run : 0;
  const preferred = resting
    ? strolling && shift > 95
      ? run - rest
      : rest
    : Math.max(0, Math.min(run, distance(group[0]!)));
  function clearance(p: Vector2) {
    let risk = 0;
    for (const other of [pad, ...residents]) {
      const dx = Math.abs(p.x - other.x) * w;
      const dy = (p.y - other.y) * h;
      const center = other === pad;
      const radius = center ? (arriving ? 86 : 62) : size * 0.72;
      if (dx > radius) continue;
      const depth = dy < 0 ? size + 48 : size * 0.69;
      risk += Math.max(0, 1 - Math.max(dx / radius, Math.abs(dy) / depth)) * (center ? 4 : 1);
    }
    return risk;
  }
  const riskAt = (at: number) => group.reduce((sum, _, i) => sum + clearance(point(at + i * gap)), 0);
  let target = preferred;
  let cost = riskAt(target) * 10;
  if (cost > 0) {
    for (let k = 0; k <= 10; k++) {
      const d = (run * k) / 10;
      const score = riskAt(d) * 10 + Math.abs(d - preferred) / length;
      if (score < cost) {
        target = d;
        cost = score;
      }
    }
  }
  return group.map((person, i) => {
    const old = prior.get(person.look.sprite);
    const dest = target + i * gap;
    const from = old ? distance(old) : dest;
    const delta = dest - from;
    const speed = resting ? 2.6 : 6;
    const next = still
      ? dest
      : Math.max(0, Math.min(length, from + Math.max(-speed, Math.min(speed, delta))));
    const position = point(next);
    const moving = !still && Math.abs(next - from) > 0.1;
    const seated = resting && !moving && !strolling && (party.seed + i) % 3 !== 0;
    const direction = moving
      ? vertical
        ? delta > 0
          ? 'south'
          : 'north'
        : delta > 0
          ? 'east'
          : 'west'
      : person.direction;
    return {
      ...person,
      ...position,
      seated,
      yielding: clearance(position) > 0.15,
      walking: moving || (!resting && person.walking && cost === 0),
      direction: seated ? (i < (group.length - 1) / 2 ? 'east' : 'west') : direction,
      frame: still ? 0 : resting ? Math.floor(tick / (moving ? 2 : 5)) + i : person.frame,
      hop: resting ? 0 : person.hop,
      tilt: resting ? 0 : person.tilt,
      speech: resting ? undefined : person.speech,
      emote: resting ? (!still && !moving && i === 0 && shift < 8 ? 0 : undefined) : person.emote,
    };
  });
}
