import type { Vector2 } from '../../../contracts/world';
import type { Point } from '../strips';
import { dot, type Seat } from './board';

const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const same = (a: Point, b: Point) => far(a, b) < 0.5;
/** The nearest point to `p` on the line from `a` to `b`. */
function closest(p: Point, a: Point, b: Point): Point {
  const dx = b[0] - a[0], dy = b[1] - a[1], long = dx * dx + dy * dy;
  const part = long ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / long)) : 0;
  return [a[0] + dx * part, a[1] + dy * part];
}

/** The shortest walk between two places, along the lines people walk on. Everything in picture pixels. */
export function walkBetween(ways: Point[][], from: Point, to: Point): Point[] {
  const lines = ways.flatMap((way) => way.slice(1).map((b, i): [Point, Point] => [way[i]!, b]));
  const onto = (p: Point) => lines.map(([a, b]) => closest(p, a, b)).reduce((best, q) => (far(p, q) < far(p, best) ? q : best));
  const start = onto(from), end = onto(to);
  // Where someone steps onto a line, that line gets one more point.
  const points: Point[] = [];
  const index = (p: Point) => {
    const found = points.findIndex((q) => same(p, q));
    return found < 0 ? points.push(p) - 1 : found;
  };
  const next = new Map<number, Set<number>>();
  const join = (a: number, b: number) => { next.set(a, (next.get(a) ?? new Set()).add(b)); };
  for (const [a, b] of lines) {
    const along = [a, ...[start, end].filter((p) => same(closest(p, a, b), p)), b].sort((p, q) => far(a, p) - far(a, q)).map(index);
    along.slice(1).forEach((p, i) => { join(p, along[i]!); join(along[i]!, p); });
  }
  const s = index(start), e = index(end);
  const cost = points.map(() => Infinity), before = points.map(() => -1), open = new Set(points.keys());
  cost[s] = 0;
  while (open.size) {
    const here = [...open].reduce((a, b) => (cost[b]! < cost[a]! ? b : a));
    open.delete(here);
    if (here === e || cost[here] === Infinity) break;
    for (const other of next.get(here) ?? []) {
      const sum = cost[here]! + far(points[here]!, points[other]!);
      if (sum < cost[other]!) { cost[other] = sum; before[other] = here; }
    }
  }
  const walk: Point[] = [];
  for (let i = e; i >= 0; i = before[i]!) walk.unshift(points[i]!);
  // Lines that don't meet: they cut across rather than never arrive.
  if (!same(walk[0]!, start)) walk.unshift(start);
  return [from, ...walk, to].filter((p, i, list) => i === 0 || !same(p, list[i - 1]!));
}

/** From percent of the place to picture pixels. */
export const pixels = ({ x, y }: Vector2): Point => [x / dot.x, y / dot.y];
/** The whole way from a spot to somewhere else in the place, starting at the spot. */
export function wayTo(ways: Point[][], seat: Seat, to: Vector2): Point[] {
  const out = [seat, ...seat.out].map(pixels);
  return [...out.slice(0, -1), ...walkBetween(ways, out.at(-1)!, pixels(to))];
}
/** The way back to a spot from wherever they are, or nothing when they are there already. A few steps away they go straight. */
export function wayHome(ways: Point[][], seat: Seat, from: Vector2): Point[] | undefined {
  const a = pixels(from), b = pixels(seat);
  if (far(a, b) < 1) return;
  return far(a, b) < 26 ? [a, b] : wayTo(ways, seat, from).reverse();
}
export const long = (way: Point[]) => way.slice(1).reduce((sum, p, i) => sum + far(way[i]!, p), 0);
/** The point this far along a way. */
export function along(way: Point[], distance: number): Point {
  let left = Math.max(0, distance);
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1]!, b = way[i]!, leg = far(a, b);
    if (left <= leg) return [a[0] + ((b[0] - a[0]) * left) / (leg || 1), a[1] + ((b[1] - a[1]) * left) / (leg || 1)];
    left -= leg;
  }
  return way.at(-1)!;
}
