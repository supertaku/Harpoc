import { ENVIRONMENT_ANIMATIONS } from '../../../engine/animation/environmentAnimations';
import { parkPixel } from '../steps';
import { at, type Piece } from './kit';

/** A moving picture in its own size. */
export const live = (id: string, x: number, y: number): Piece =>
  [id, x, y, ENVIRONMENT_ANIMATIONS['environment.' + id]!.frames[0]!.width * parkPixel.x];

// Lighting.tsx lights up lamps by name. A lamp too thin to see gives fires, candles and mushrooms their glow at night.
export const glow = (x: number, y: number): Piece => ['lanternpost', x, y, 0.01];

/** Rows of trees all around a place, with a gap at each of the four ways out. `open` keeps other spots clear. */
export function woods(kinds: string[], open: (x: number, y: number) => boolean = () => false, rows = [6, 10, 14.5, 19, 86.4, 90, 94, 98, 102]): Piece[] {
  const trees = rows.flatMap((y, r) => Array.from({ length: 14 }, (_, i) => {
    const x = i * 7.8 - 1 + (r % 2) * 3.9;
    return at(kinds[(i * 3 + r * 2) % kinds.length]!, x, y + ((i * 7 + r) % 4) * 0.3);
  })).filter(([, x, y]) => Math.abs(x - 50) > 6 || y < 16 || y > 95);
  const sides = Array.from({ length: 11 }, (_, i) => 29 + i * 5.2 + (i > 4 ? 2 : 0)).filter((_, i) => i !== 4)
    .flatMap((y, i) => [at(kinds[i % kinds.length]!, 1 + (i % 2) * 2, y), at(kinds[(i + 3) % kinds.length]!, 99 - (i % 2) * 2, y + 1)]);
  return [...trees, ...sides].filter(([, x, y]) => !open(x, y)).sort((a, b) => a[2] - b[2]);
}
