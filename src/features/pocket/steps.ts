import type { Direction, Vector2 } from '../../contracts/world';
import type { Beat } from './duets';
import { heading } from './model';

// The building blocks of every activity: what a body does, step by step. Positions are percentages of the scene, like the scenery they belong to.
export type Step = Beat & {
  face?: Direction;
  to?: Vector2;
  // Leaves this many of the 32 picture rows out, so legs disappear behind a table or into a sofa.
  tuck?: number;
  rush?: boolean;
  puff?: boolean;
  food?: string;
  // Goes up and down with this end of the seesaw.
  ride?: 'left' | 'right';
};
export type Seat = Vector2 & { steps: (random: () => number) => Step[] };
export type Spot = {
  id: string;
  seats: Seat[];
  // Suits Quiet Hours.
  quiet?: boolean;
  // More fun with someone else, so a friend may join.
  shared?: boolean;
};

// Whoever walks looks where they are going, on every screen shape. Other steps keep the side they were given:
// people float, swing and hop sideways on purpose. `from` and `to` are percentages of the scene.
export function facing({ look, face, to }: Step, from: Vector2, width: number, height: number): Step['face'] {
  if (look !== 'walk' || !to) return face;
  const x = ((to.x - from.x) * width) / 100, y = ((to.y - from.y) * height) / 100;
  return Math.hypot(x, y) < 2 ? face : heading(x, y);
}

// One picture pixel in percent of the scene. Rooms are two phones wide, outdoor places three.
export const roomPixel = { x: 0.2125, y: 0.0982 };
export const parkPixel = { x: 0.153, y: 0.0706 };
export const on = (pixel: Vector2, x: number, base: number, width: number, height: number) => (sx: number, sy: number): Vector2 =>
  ({ x: x + (sx - width / 2) * pixel.x, y: base - (height - sy) * pixel.y });

export const pick = <T,>(random: () => number, list: readonly T[]) => list[Math.floor(random() * list.length)]!;
export const times = <T,>(count: number, make: (i: number) => T[]) => Array.from({ length: count }, (_, i) => make(i)).flat();

export function nap(random: () => number): Step[] {
  return [
    { ms: 900, look: 'sleep', face: 'south', feeling: '🥱' },
    { ms: 9000 + random() * 9000, look: 'sleep', face: 'south', feeling: 'sleepy' },
    { ms: 700, look: 'sleep', face: 'south', feeling: '😊' },
  ];
}
export const dine = (face: 'east' | 'west', food: string) => (random: () => number): Step[] => [
  { ms: 900, look: 'seat', face, feeling: '😋' },
  { ms: 5200 + random() * 3000, look: 'seat', face, move: 'munch', food },
  { ms: 1300, look: 'seat', face, move: 'giggle', feeling: pick(random, ['😆', 'love', '🤤']) },
  { ms: 4200 + random() * 2500, look: 'seat', face, move: 'munch', food },
  { ms: 900, look: 'seat', face, move: 'hop', feeling: '😌' },
];
// Facing us from a sofa or bench, with the legs tucked away.
export const lounge = (tuck: number) => (random: () => number): Step[] => {
  const look = random() < 0.5 ? 'read' : 'phone';
  return [
    { ms: 6000 + random() * 4000, look, tuck, face: 'south' },
    { ms: 1200, look, tuck, face: 'south', move: 'giggle', feeling: pick(random, ['😂', '😮', 'love']) },
    { ms: 4000 + random() * 4000, look, tuck, face: 'south' },
    ...(look === 'read' && random() < 0.5 ? [{ ms: 4200, look, tuck, face: 'south', move: 'nod', feeling: 'sleepy' } as Step] : []),
  ];
};
export const watch = (random: () => number): Step[] => [
  { ms: 4000 + random() * 2500, look: 'stand', face: 'north', tuck: 6 },
  { ms: 1300, look: 'stand', face: 'north', tuck: 6, move: 'hops', feeling: pick(random, ['😂', '😱', '😮']) },
  { ms: 4000 + random() * 2500, look: 'stand', face: 'north', tuck: 6 },
  { ms: 1000, look: 'stand', face: 'north', tuck: 6, move: 'giggle', feeling: '😆' },
];
export const piano = (random: () => number): Step[] => [
  { ms: 700, look: 'stand', face: 'north', tuck: 5, move: 'stretch' },
  { ms: 6500 + random() * 4000, look: 'stand', face: 'north', tuck: 5, move: 'sway', feeling: 'music' },
  { ms: 1000, look: 'stand', face: 'south', move: 'hop', feeling: '😌', spark: true },
];
export const cook = (random: () => number): Step[] => [
  { ms: 3600 + random() * 2000, look: 'stand', face: 'north', move: 'munch' },
  { ms: 520, look: 'stand', face: 'north', move: 'startle', feeling: '🍳' },
  { ms: 3000 + random() * 2000, look: 'stand', face: 'north', move: 'munch', feeling: 'music' },
  { ms: 1000, look: 'stand', face: 'south', move: 'hop', feeling: '😋' },
];
export const play = (face: 'east' | 'west', toys: string) => (random: () => number): Step[] => [
  { ms: 3600 + random() * 2500, look: 'sit', face, move: 'dig' },
  { ms: 1200, look: 'sit', face, move: 'giggle', feeling: toys },
  { ms: 3600 + random() * 2500, look: 'sit', face, move: 'dig' },
];

export const picnic = (face: 'east' | 'west', food: string) => (random: () => number): Step[] => [
  { ms: 1200, look: 'sit', face, feeling: '😋' },
  { ms: 5200 + random() * 3000, look: 'sit', face, move: 'munch', food },
  { ms: 1400, look: 'sit', face, move: 'giggle', feeling: pick(random, ['😂', 'love', '🐜']) },
  { ms: 4000 + random() * 2500, look: 'sit', face, move: 'munch', food },
];
