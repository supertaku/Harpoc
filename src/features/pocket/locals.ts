import type { Vector2 } from '../../contracts/world';

export type Lane = { a: Vector2; b: Vector2; look: { sprite: number } };

/** Back and forth along one street, with a rest at each end. */
export function passerAt(lane: Lane, tick: number, width: number) {
  const { a, b, look: { sprite } } = lane;
  const steps = Math.max(1, Math.round((Math.hypot(b.x - a.x, (b.y - a.y) * 2.2) * width) / (2.3 + (sprite % 5) * 0.36)));
  const half = steps + 13 + (sprite % 23);
  const time = (tick + sprite * 47) % (half * 2);
  const forward = time < half;
  const fraction = Math.min(1, (time % half) / steps);
  return {
    x: a.x + (b.x - a.x) * (forward ? fraction : 1 - fraction),
    y: a.y + (b.y - a.y) * (forward ? fraction : 1 - fraction),
    vertical: b.y !== a.y,
    walking: fraction < 1,
    forward,
  };
}
