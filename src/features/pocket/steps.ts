import type { Direction, Vector2 } from '../../contracts/world';
import type { Beat } from './duets';
import { heading } from './model';

// The building block of every little scene: what a body does for a moment. Positions are percentages of the place.
export type Step = Beat & {
  face?: Direction;
  to?: Vector2;
  // Leaves this many of the 32 picture rows out, so legs disappear behind a table or into a sofa.
  tuck?: number;
  rush?: boolean;
  puff?: boolean;
  // Something on a plate, going to the mouth bite by bite.
  food?: string;
  // Something small in both hands, such as a cup or a cake.
  carry?: string;
};

// Whoever walks looks where they are going, on every screen shape. Other steps keep the side they were given:
// people float, swing and hop sideways on purpose. `from` and `to` are percentages of the place.
export function facing({ look, face, to }: Step, from: Vector2, width: number, height: number): Step['face'] {
  if (look !== 'walk' || !to) return face;
  const x = ((to.x - from.x) * width) / 100, y = ((to.y - from.y) * height) / 100;
  return Math.hypot(x, y) < 2 ? face : heading(x, y);
}

export const pick = <T,>(random: () => number, list: readonly T[]) => list[Math.floor(random() * list.length)]!;
export const times = <T,>(count: number, make: (i: number) => T[]) => Array.from({ length: count }, (_, i) => make(i)).flat();
