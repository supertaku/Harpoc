import type { Vector2 } from '../../contracts/world';
import { s } from './maps/acts';
import { board, dot, spot, type Place, type Seat } from './maps/board';
import { lasts, walk } from './maps/direct';
import { along, long, pixels, walkBetween } from './maps/ways';
import { heading } from './model';
import { pick, type Step } from './steps';
import type { Point } from './strips';

// Everybody who only comes through: strangers, someone with a parcel, Pip on his rounds, a parade. They hold
// nothing, and their whole visit is one list of steps from the moment they walk in.
export type Extra = {
  key: number;
  as: 'pip' | 'puppy' | number;
  // In percent of the place.
  from: Vector2;
  steps: Step[];
  /** When they hand over what they brought, in milliseconds. */
  hands?: number;
};
type Visit = Pick<Extra, 'from' | 'steps' | 'hands'>;

const outside = ([x, y]: Point) => x <= 0 || x >= board.width || y >= board.height;
/** The street, the front door, the end of the pier: where people come from. */
export const entrances = (place: Place): Point[] => {
  const ends = place.passers.flatMap(({ way }) => [way[0]!, ...(outside(way.at(-1)!) ? [way.at(-1)!] : [])]);
  return ends.filter((p, i) => ends.findIndex((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 30) === i);
};
const lines = (place: Place) => [...place.ways, ...place.passers.map(({ way }) => way)];

/** A stranger with an errand of their own. Whoever ends up inside goes back the way they came. */
export function stranger(place: Place, index: number, random = Math.random): Visit {
  const { way, stops = {}, pace = place.rhythm.pace } = place.passers[index % place.passers.length]!;
  const steps = way.slice(1).flatMap((to, i) => [...walk([way[i]!, to], pace), ...(stops[i + 1]?.(random) ?? [])]);
  return { from: spot(...way[0]!), steps: outside(way.at(-1)!) ? steps : [...steps, ...walk([...way].reverse(), pace)] };
}

/** Walks in with something in hand, right up to whoever it is for, and leaves again. */
export function delivery(place: Place, seat: Seat, item: string, random = Math.random): Visit {
  const from = pick(random, entrances(place)), out = [seat, ...seat.out].map(pixels), feet = out[0]!;
  // Up to their desk the way they go in and out themselves, but never on their toes.
  const near = along(out, 20), close = long(out) < 14;
  const stop: Point = close ? [feet[0] + (feet[0] > board.width / 2 ? -20 : 20), feet[1] + 2] : near;
  const inward = close ? [] : out.filter((_, i) => i && long(out.slice(0, i + 1)) > 20.5).reverse();
  const arrive = walkBetween(lines(place), from, inward[0] ?? stop), way = inward.length ? [...arrive, ...inward.slice(1), stop] : arrive, comes = walk(way, place.rhythm.pace * 1.1, { carry: item });
  const face = heading(feet[0] - stop[0], feet[1] - stop[1]);
  return {
    from: spot(...from), hands: lasts(comes) + 500,
    steps: [...comes, s(500, { face, carry: item, move: 'hop' }), s(2700, { face, move: 'hops', feeling: '👋' }), ...walk([...way].reverse(), place.rhythm.pace)],
  };
}

/** Pip looks in, stops here and there, and leaves by another way if there is one. */
export function rounds(place: Place, random = Math.random): Visit {
  const doors = entrances(place), from = pick(random, doors), to = pick(random, doors.length > 1 ? doors.filter((door) => door !== from) : doors);
  const inside = place.ways.flat().filter(([x, y]) => x > 16 && x < board.width - 16 && y > 100 && y < 370);
  const stops = [pick(random, inside), pick(random, inside)];
  let here = from;
  const steps = [...stops, to].flatMap((next, i) => {
    const leg = walk(walkBetween(lines(place), here, next), place.rhythm.pace);
    here = next;
    return i === stops.length ? leg : [...leg, pick(random, [
      s(2600, { feeling: '👋' }), s(2400, { move: 'hops', feeling: '😊' }), s(3000, { feeling: '🎶', move: 'sway' }),
    ])];
  });
  return { from: spot(...from), steps };
}
/** The puppy does everything Pip does, half a step behind and to his side. */
export const following = ({ from, steps }: Visit): Visit => {
  const beside = ({ x, y }: Vector2) => ({ x: x - 13 * dot.x, y: y + 2 * dot.y });
  return { from: beside(from), steps: [s(260), ...steps.map((step) => ({ ms: step.ms, look: step.look, ...(step.to ? { to: beside(step.to) } : { move: 'hops' as const }) }))] };
};

/** One walk right across a place, for a parade: the longest way through that starts and ends out of sight. */
export function routeAcross(place: Place): Point[] {
  const through = place.passers.map(({ way }) => way).filter((way) => outside(way[0]!) && outside(way.at(-1)!));
  if (through.length) return through.reduce((a, b) => (long(b) > long(a) ? b : a));
  const doors = entrances(place), from = doors[0]!;
  const far = place.ways.flat().map((p) => walkBetween(lines(place), from, p)).reduce((a, b) => (long(b) > long(a) ? b : a));
  return [...far, ...[...far].reverse().slice(1)];
}
const music = ['🎺', '🥁', '🎶', '🎉', '🎵'];
/** Pip in front and a band behind him, or somebody with far too many balloons. */
export function procession(place: Place, kind: 'parade' | 'balloons', look: () => number): Omit<Extra, 'key'>[] {
  const way = routeAcross(place), pace = 34, from = spot(...way[0]!);
  if (kind === 'balloons') return [{ as: look(), from, steps: walk(way, pace, { feeling: '🎈🎈🎈' }) }];
  return Array.from({ length: 6 }, (_, i) => ({
    as: i ? look() : 'pip' as const, from, steps: [s(1 + i * 640), ...walk(way, pace, { feeling: music[i % music.length]! })],
  }));
}
