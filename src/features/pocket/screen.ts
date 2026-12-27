import type { Direction, Vector2 } from '../../contracts/world';
import { board, clear, type Place } from './maps/board';
import { pixels } from './maps/ways';

/**
 * Where a place goes on the screen. It fills all of it, unless the bars at the top and bottom would cover somebody:
 * on short screens it is drawn a little lower and smaller, so all twelve spots stay in view. On a tablet it stays
 * in the middle, or the tables would drift apart.
 */
export function fitPlace(width: number, height: number, top: number, bottom: number) {
  const unit = height / board.height;
  const roomy = clear.top * unit >= top && (board.height - clear.bottom) * unit >= bottom;
  const tall = roomy ? height : Math.min(height, ((height - top - bottom) * board.height) / (clear.bottom - clear.top));
  const wide = Math.min(width, ((tall * board.width) / board.height) * 1.2);
  return { left: (width - wide) / 2, top: Math.max(0, Math.min(height - tall, top - (clear.top / board.height) * tall)), width: wide, height: tall };
}

/** The spot somebody would land on when they are let go here, in fractions of the place. */
export function landing({ seats }: Place, p: Vector2): number | undefined {
  const x = p.x * board.width, y = p.y * board.height;
  const far = seats.map(pixels).map(([a, b]) => Math.hypot(a - x, b - y));
  const nearest = far.indexOf(Math.min(...far));
  return far[nearest]! < 34 ? nearest : undefined;
}

/** The edge a finger carries somebody to. The bottom has its own two doors while somebody is in the air. */
export function edgeAt({ x, y }: Vector2, width: number, height: number): Direction | undefined {
  return x <= width * 0.045 ? 'west' : x >= width * 0.955 ? 'east' : y <= height * 0.085 ? 'north' : undefined;
}

const sides = new WeakMap<Place, Record<Direction, Vector2>>();
/** Where the little arrows to the next places go: at each side, as far from everybody as possible. Their middle, in picture pixels. */
export function doorsOf(place: Place): Record<Direction, Vector2> {
  const ready = sides.get(place);
  if (ready) return ready;
  // From the icon over their head to the name under their feet.
  const boxes = place.seats.map(pixels).map(([x, y]) => ({ left: x - 12, right: x + 12, top: y - 53, bottom: y + 9 }));
  const room = ({ x, y }: Vector2) => Math.min(...boxes.map((box) => Math.max(box.left - x, x - box.right, box.top - y, y - box.bottom)));
  const best = (spots: Vector2[]) => spots.reduce((a, b) => (room(b) > room(a) + 0.5 ? b : a));
  const heights = Array.from({ length: 27 }, (_, i) => 212 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 10).filter((y) => y > 74 && y < 352);
  const widths = Array.from({ length: 17 }, (_, i) => 108 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 10);
  const found = {
    west: best(heights.map((y) => ({ x: 7, y }))), east: best(heights.map((y) => ({ x: board.width - 7, y }))),
    north: best(widths.map((x) => ({ x, y: clear.top + 6 }))), south: best(widths.map((x) => ({ x, y: clear.bottom - 7 }))),
  };
  sides.set(place, found);
  return found;
}
