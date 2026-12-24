import { lane, oval, slab, strip, type Point } from '../strips';
import { lounge, on, parkPixel, pick, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Hoops: the court fills the middle, with the crowd above it, skaters and snacks below, and a warm-up lawn beside it.

const box = (left: number, top: number, right: number, bottom: number): Point[] => [[left, top], [right, top], [right, bottom], [left, bottom]];
const line = (...points: Point[]) => strip('track', 0.3, points);
const arc = (x: number, side: 1 | -1): Point[] => Array.from({ length: 17 }, (_, i) => {
  const turn = (i / 16 - 0.5) * Math.PI;
  return [x + side * Math.cos(turn) * 13, 50 + Math.sin(turn) * 7.6];
});
const ground = [
  lane(7, [50, 18], [50, 38]), lane(7, [50, 62], [50, 92]), lane(7, [-4, 50], [28, 50]), lane(7, [72, 50], [104, 50]),
  lane(4.6, [50, 70], [34, 70]), lane(4.6, [50, 72], [96, 72]), lane(4, [50, 31], [94, 31]), lane(4, [50, 31], [8, 31]),
  slab('road', ...box(5, 66.4, 35, 82.6)),
  slab('wood', ...box(6, 67.4, 10, 81.6)), slab('wood', ...box(30, 67.4, 34, 81.6)), slab('wood', ...box(17.6, 72.8, 22.4, 74.6)),
  slab('track', ...box(27, 37.8, 73, 62.2)),
  slab('clay', ...box(30, 40, 70, 60)),
  slab('track', ...box(30, 46.2, 38.6, 53.8)), slab('track', ...box(61.4, 46.2, 70, 53.8)),
  strip('track', 0.3, box(30, 40, 70, 60), true),
  line([50, 40], [50, 60]), line(...arc(30, 1)), line(...arc(70, -1)),
  oval('track', 50, 50, 5, 2.5, 0.3), oval('track', 38.6, 50, 4, 2, 0.3), oval('track', 61.4, 50, 4, 2, 0.3),
];

const pieces: Piece[] = [
  // The crowd
  ...row('stands', 36.8, [32, 42, 58, 68]), ...row('stadium', 38.4, [25, 75]), at('poster', 37, 29.4), at('posterblue', 63, 29.4),
  // Court
  at('hoopwest', 31.4, 50.4), at('hoopeast', 68.6, 50.4), ...row('seats', 63.8, [38, 62]), ...row('stadium', 65.4, [25.4, 74.6]), at('ball', 41, 63.6), at('bucket', 57, 63.6),
  // Warm-up lawn
  at('building.town.gym', 15, 28), at('bars', 15, 42), at('towelgreen', 11, 57.6), at('towelpurple', 18, 57.6), at('elm', 8, 38), at('bush', 22, 60.4),
  ...row('hedgegreen', 47.6, [7, 11.9, 16.8]),
  // Trampoline lawn
  at('building.town.parlor', 86, 28), at('elm', 93, 40), at('bush', 80, 35.6), at('blossom', 90, 45.4), at('cone', 78.6, 45.6), at('pear', 93, 60), at('blossom', 80, 58.6),
  // Skate corner
  at('cone', 14, 83.4), at('cone', 26, 83.4), at('citylight', 36.4, 82.8), at('bin', 37.4, 68.8), at('amp', 4, 65.6),
  // Snacks
  at('truck', 87, 70.4), at('fries', 73.6, 70.6), at('sweets', 65, 70.6), ...row('table', 78.4, [66, 82]), at('umbrella', 74, 79), at('menu', 79.4, 70.4), at('benchlong', 60, 78), at('citylight', 56, 70),
  at('lime', 90, 79), at('bin', 70.6, 78),
];
const life: Piece[] = [
  ['trampoline', 84, 44.6, 48 * parkPixel.x],
  ['drinking', 86, 57.6, 32 * parkPixel.x],
  ['pigeon', 57, 67.6, 16 * parkPixel.x],
  ['butterflyred', 11, 49, 16 * parkPixel.x],
];

/** Trees and a row of flats around the sports ground, with a gap at each way out. */
function border(): Piece[] {
  const kinds = ['elm', 'pear', 'oakwide', 'elm', 'pine', 'oakwide', 'pine'];
  const trees = [4, 8.4, 20.4, 90, 94.4, 99, 103].flatMap((y, r) => Array.from({ length: 14 }, (_, i) =>
    at(kinds[(i * 3 + r) % kinds.length]!, i * 7.8 - 1 + (r % 2) * 3.9, y + ((i * 7 + r) % 4) * 0.3)));
  const flats = [at('building.town.flats', 20, 19.6), at('building.town.walkup', 40, 19), at('building.town.brick', 61, 18.6), at('building.town.flats', 85, 19.8)];
  const sides = [35, 41, 57, 63, 76, 84].flatMap((y, i) => [at(kinds[(i + 1) % 7]!, 0.8, y), at(kinds[(i + 4) % 7]!, 99.2, y + 1.4)]);
  const open = ([, x, y]: Piece) => Math.abs(x - 50) > 6.5 || y < 9;
  return [...trees.filter(open), ...flats, ...sides].sort((a, b) => a[2] - b[2]);
}

const dribble = (face: 'east' | 'west'): Step => ({ ms: 1650, look: 'stand', face, move: 'hops', feeling: '🏀' });
// Runs in, jumps, and scores about half the time.
const shoot = (side: 1 | -1) => (random: () => number): Step[] => {
  const face = side > 0 ? 'east' : 'west', back = side > 0 ? 'west' : 'east';
  const start = { x: 50 + side * 9.4, y: 54.6 }, hoop = { x: 50 + side * 14, y: 51 };
  return [
    ...times(1 + Math.floor(random() * 2), () => {
      const goal = random() < 0.5;
      return [
        dribble(face),
        { ms: 700, look: 'walk', face, to: hoop, rush: true, feeling: '🏀' },
        { ms: 340, look: 'stand', face, move: 'hop', feeling: '🏀' },
        { ms: 700, look: 'stand', face: 'north', feeling: goal ? '🗑️' : 'oh' },
        goal ? { ms: 1650, look: 'stand', face: 'south', spin: true, move: 'hops', feeling: '🎉', spark: true } : { ms: 1500, look: 'stand', face: 'south', move: 'shrink', feeling: '🤷' },
        { ms: 1500, look: 'walk', face: back, to: start },
      ] as Step[];
    }),
    { ms: 900, look: 'stand', face: 'south', move: 'hop', feeling: '😌' },
  ];
};
const pass = (face: 'east' | 'west', first: boolean) => (random: () => number): Step[] => [
  ...(first ? [] : [{ ms: 760, look: 'stand', face } as Step]),
  ...times(4, () => [{ ms: 340, look: 'stand', face, move: 'hop', feeling: '🏀' }, { ms: 1180, look: 'stand', face }] as Step[]),
  random() < 0.5 ? { ms: 1300, look: 'stand', face, move: 'sneeze', feeling: '😵' } : { ms: 1300, look: 'stand', face, spin: true, feeling: '😎' },
  { ms: 1200, look: 'stand', face, move: 'giggle', feeling: '😆' },
];
const cheer = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1800, look: 'stand', face: 'south', tuck: 6, feeling: '🍿' },
  { ms: 1650, look: 'stand', face: 'south', tuck: 6, move: 'hops', feeling: pick(random, ['📣', '👏', '🎉']) },
  { ms: 2400 + random() * 1800, look: 'stand', face: 'south', tuck: 6, move: 'sway' },
  { ms: 1300, look: 'stand', face: 'south', tuck: 6, move: 'shrink', feeling: pick(random, ['😱', '🙈', '😤']) },
  { ms: 1650, look: 'stand', face: 'south', tuck: 6, move: 'hops', feeling: '👏' },
];
// Up one ramp, down again, and across to the other.
const skate = (y: number) => (random: () => number): Step[] => [
  ...times(2, () => [
    { ms: 1100, look: 'stand', face: 'east', to: { x: 31.4, y }, rush: true, feeling: '🛹' },
    { ms: 340, look: 'stand', face: 'east', move: 'hop' },
    { ms: 1100, look: 'stand', face: 'west', to: { x: 8.6, y }, rush: true, feeling: '🛹' },
    { ms: 340, look: 'stand', face: 'west', move: 'hop' },
  ] as Step[]),
  { ms: 800, look: 'stand', face: 'east', to: { x: 20, y } },
  ...(random() < 0.45
    ? [{ ms: 1500, look: 'stand', face: 'south', move: 'flop', feeling: '😵', puff: true } as Step, { ms: 1000, look: 'stand', face: 'south', move: 'giggle', feeling: '😅' } as Step]
    : [{ ms: 1500, look: 'stand', spin: true, move: 'hops', feeling: '🤟', spark: true } as Step]),
];
const jump = (random: () => number): Step[] => [
  { ms: 3440, look: 'stand', face: 'south', move: 'bounce' },
  { ms: 1720, look: 'stand', spin: true, move: 'bounce', feeling: '🤩' },
  ...(random() < 0.4 ? [{ ms: 1500, look: 'stand', face: 'south', move: 'flop', feeling: '😵' } as Step] : []),
  { ms: 2580, look: 'stand', face: 'south', move: 'bounce' },
];
const yoga = (random: () => number): Step[] => [
  { ms: 3600 + random() * 2000, look: 'sit', face: 'east', feeling: '🧘' },
  { ms: 1200, look: 'stand', face: 'south', move: 'stretch' },
  { ms: 1700, look: 'stand', face: 'south', move: 'nod', feeling: 'sleepy' },
  { ms: 3600 + random() * 2000, look: 'sit', face: 'west', feeling: '😌' },
];
const bar = on(parkPixel, 15, 42, 48, 32);
const pullUps = (random: () => number): Step[] => [
  ...times(2 + Math.floor(random() * 2), () => [
    { ms: 700, look: 'stand', face: 'south', to: bar(11, 27) }, { ms: 900, look: 'stand', face: 'south', to: bar(11, 33), feeling: '😣' },
  ] as Step[]),
  { ms: 460, look: 'stand', face: 'south', to: bar(11, 36), move: 'startle', puff: true },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '💪', spark: true },
];
const sip = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'munch', feeling: '💧' },
  { ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: '💦' },
  { ms: 1300, look: 'stand', face: 'south', move: 'shiver', feeling: '😳' },
];
const snack = (food: string) => (random: () => number): Step[] => [
  { ms: 3600 + random() * 2000, look: 'stand', tuck: 6, face: 'south', move: 'munch', feeling: food },
  { ms: 1300, look: 'stand', tuck: 6, face: 'south', move: 'giggle', feeling: pick(random, ['😋', '🌶️', '🤤']) },
  { ms: 3600 + random() * 2000, look: 'stand', tuck: 6, face: 'south', move: 'munch', feeling: food },
];
const stand = (x: number) => on(parkPixel, x, 36.8, 64, 48);
const bench = on(parkPixel, 60, 78, 48, 32);
const team = on(parkPixel, 38, 63.8, 48, 16);
const trampoline = on(parkPixel, 84, 44.6, 48, 80);

const spots: Spot[] = [
  { id: 'shooting', shared: true, seats: [{ x: 59.4, y: 54.6, steps: shoot(1) }, { x: 40.6, y: 54.6, steps: shoot(-1) }] },
  { id: 'passing', shared: true, seats: [{ x: 44, y: 44.6, steps: pass('east', true) }, { x: 56, y: 44.6, steps: pass('west', false) }] },
  { id: 'crowd', shared: true, seats: [{ ...stand(42)(24, 38), steps: cheer }, { ...stand(58)(38, 38), steps: cheer }] },
  { id: 'team bench', shared: true, quiet: true, seats: [{ ...team(13, 14), steps: lounge(6) }, { ...team(35, 14), steps: lounge(6) }] },
  { id: 'skate ramps', shared: true, seats: [{ x: 20, y: 71.4, steps: skate(71.4) }, { x: 20, y: 78.6, steps: skate(78.6) }] },
  { id: 'trampoline', seats: [{ ...trampoline(24, 52), steps: jump }] },
  { id: 'warm up', shared: true, quiet: true, seats: [{ x: 11, y: 57, steps: yoga }, { ...bar(11, 36), steps: pullUps }] },
  { id: 'water tap', seats: [{ x: 86, y: 58.2, steps: sip }] },
  { id: 'snack bench', seats: [{ ...bench(24, 28), steps: snack('🍟') }] },
];

export const hoops: Outdoor = { pieces, life, border, ground, spots };
