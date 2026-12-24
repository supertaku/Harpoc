import type { Vector2 } from '../../contracts/world';
import { spots } from './maps';
import type { Spot, Step } from './steps';

export { spots };

// A character in no hurry. These need no furniture, so they happen in every place.
export function habit(quiet: boolean, random = Math.random): Step | undefined {
  const mood = random();
  if (mood > (quiet ? 0.86 : 0.52)) return;
  const side = random() < 0.5 ? 'east' : 'west';
  if (mood < (quiet ? 0.62 : 0.2)) return { ms: 4500 + random() * 3000, look: 'sit', face: side, feeling: quiet ? 'sleepy' : undefined };
  if (mood < (quiet ? 0.74 : 0.36)) return { ms: 5000 + random() * 3000, look: 'phone', face: 'south' };
  if (mood < (quiet ? 0.86 : 0.45)) return { ms: 5000 + random() * 3000, look: 'read', face: 'south' };
  return { ms: 1200, look: 'stand', face: 'south', move: 'stretch' };
}

// Who is using which seat. `aboard` is false while they are still on their way.
export type Seats = Map<string, { id: number; aboard: boolean }>;
export const seatKey = (spot: Spot, seat: number) => spot.id + '/' + seat;
/** Free characters that come with a new place: one for every seat, so each activity can be seen. */
export const company = (theme: number) => Math.max(8, (spots[theme] ?? []).reduce((sum, { seats }) => sum + seats.length, 0));
// Most may be busy at once. The others stroll and meet each other.
export const busiest = (people: number) => Math.max(3, Math.round(people * 0.7));

/** A free seat to head for, or nothing. Someone sitting alone at a shared spot is good company. */
export function choose(theme: number, taken: Seats, from: Vector2, quiet: boolean, people: number, random = Math.random) {
  const list = spots[theme] ?? [];
  const inUse = (spot: Spot) => spot.seats.some((_, i) => taken.has(seatKey(spot, i)));
  const full = taken.size >= busiest(people);
  const options = list.flatMap((spot) => {
    const used = inUse(spot);
    if ((quiet && !spot.quiet) || full || (used && !spot.shared)) return [];
    return spot.seats.flatMap((seat, i) => {
      if (taken.has(seatKey(spot, i))) return [];
      const far = Math.hypot(seat.x / 100 - from.x, (seat.y / 100 - from.y) * 1.8);
      return [{ spot, seat, key: seatKey(spot, i), weight: (used ? 5 : 1 / spot.seats.length) / (0.12 + far) }];
    });
  });
  const company = options.some(({ weight, spot }) => weight > 0 && inUse(spot));
  if (!options.length || random() > (company ? 0.85 : 0.62)) return;
  let at = random() * options.reduce((sum, { weight }) => sum + weight, 0);
  return options.find(({ weight }) => (at -= weight) <= 0) ?? options.at(-1);
}

// The seesaw's eight pictures, and how high its left end is in each, in picture pixels.
export const seesawFrameMs = 125;
export const seesawLift = [0, -3, -5, -3, 0, 3, 5, 3] as const;
export function seesawFrame(taken: Seats, now = Date.now()) {
  const left = taken.get('seesaw/0')?.aboard, right = taken.get('seesaw/1')?.aboard;
  return left && right ? Math.floor(now / seesawFrameMs) % 8 : left ? 2 : right ? 6 : 0;
}
