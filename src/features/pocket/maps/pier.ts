import { bend, dock, oval, slab, strip, trail, type Point } from '../strips';
import { lounge, nap, on, parkPixel, pick, play, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Sunset pier: one long beach with the sea on two sides and a round deck where the pier begins.

const shore = bend('water', 0,
  [95, -3], [91, 12], [87, 24], [81, 32.5], [69, 36], [58, 40], [55, 46], [55, 53], [58, 59], [64, 65], [67, 72], [63, 79], [52, 83], [36, 84.6], [18, 84], [-2, 85.6]);
const court: Point[] = [[9, 60], [23, 60], [23, 70.6], [9, 70.6]];
const ground = [
  strip('water', 0, [...shore.points, [-2, 102], [102, 102], [102, -3]], true, true),
  trail(5, [50, 20], [47, 27], [50, 36], [48, 43], [50, 50]),
  trail(4, [0, 50], [16, 51.6], [30, 49.4], [44, 50]),
  trail(4, [46, 52], [38, 58], [35, 66], [40, 75], [50, 80]),
  slab('sand', ...court),
  strip('track', 0.3, court, true),
  dock(8, [50, 50], [97, 50]),
  dock(6, [63, 49], [63, 38]),
  dock(5, [83, 50], [83, 59]),
  dock(5, [50, 80], [50, 96]),
  oval('wood', 50, 50, 9.6, 5),
];

const pieces: Piece[] = [
  // Lighthouse point
  at('building.town.beacon', 74, 30.6), at('searock', 86, 34.6), at('rock', 79.4, 34.6), at('rock', 91.4, 30.4), at('lifebuoys', 64.6, 31), at('barrel', 62, 31.2), at('barrel', 63.6, 31.8),
  // Bait shop and ice cream
  at('building.town.bait', 16, 31), at('catch', 26.4, 31.4), at('boxes', 6, 33), at('barrel', 8.6, 33.8), at('fruit', 38.4, 30.6), at('beachgate', 58, 29.6),
  at('building.town.gelato', 29, 44.8), at('menu', 39.4, 45.4), at('benchlong', 42.4, 41), at('lanternpost', 45.2, 37), at('umbrella', 17.6, 43), at('table', 12.4, 42.6), at('palm', 6, 42),
  // Beach bar
  at('bamboobar', 26.6, 57), ...row('seaseat', 58.4, [25, 28.4]), at('palm', 19, 57), at('lanternpost', 33, 56),
  // Volleyball
  at('netleft', 13.55, 66), at('netright', 18.45, 66), at('ballbeach', 27, 68), at('sidestands', 5.4, 66),
  // Sandcastles
  at('sandpalace', 28, 77), at('castle', 20, 79), at('bucket', 33.6, 78.4), at('spade', 23.8, 75), at('starfish', 36.6, 80.6), at('palm', 9, 80), at('shell', 15, 77),
  // Sunbeds
  at('sunbedblue', 45, 62.6), at('umbrella', 49.6, 61.8), at('sunbedorange', 54.2, 62.6), at('seaseat', 49.6, 64),
  at('towelgreen', 44.6, 71.4), at('sun', 49.6, 71), at('towelpurple', 54.6, 71.4), at('ballbeach', 58, 74), at('shell', 47.8, 76), at('starfish', 58.6, 66.6),
  at('guardchair', 60.4, 71.4), at('lifebuoys', 63.8, 73), at('palm', 57.4, 80.6), at('palm', 28.6, 83.6),
  // At sea
  at('skiff', 88.6, 56.6), at('rock', 70, 43), at('searock', 92, 72), at('rock', 85.6, 74), at('barrel', 69, 48.8), at('lanternpost', 76, 48.6), at('lanternpost', 92, 48.6), at('lanternpost', 63, 37.4),
];

const life: Piece[] = [
  ['ring', 65, 57, 32 * parkPixel.x],
  ['dragon', 76, 63.4, 48 * parkPixel.x],
  ['flamingo', 71, 58, 32 * parkPixel.x],
  ['buoy', 80, 68, 32 * parkPixel.x],
  ['fishing', 80, 41, 80 * parkPixel.x],
  ['gull', 68, 47.6, 32 * parkPixel.x],
  ['gull', 40, 64.6, 32 * parkPixel.x],
  ['crab', 38, 72, 32 * parkPixel.x],
];

/** Palms behind the beach, and boats and rocks out at sea, with a gap at each way out. */
function border(): Piece[] {
  const palms = [7, 11.4, 16, 20.4].flatMap((y, r) => Array.from({ length: 11 }, (_, i) =>
    at('palm', i * 10 + (r % 2) * 5 - 1, y + ((i * 7 + r) % 4) * 0.4)));
  const huts = [at('building.town.shipbar', 33, 21), at('building.town.camper', 9, 22)];
  const open = ([, x, y]: Piece) => (Math.abs(x - 50) > 6 || y < 9) && x < 88 && !(y > 13 && Math.abs(x - 74) < 13) && !(y > 13 && Math.abs(x - 33) < 13) && !(y > 13 && x < 18);
  return [...palms.filter(open), ...huts, ...row('palm', 37.6, [1.4]), ...row('palm', 45, [2.6]), at('palm', 1.6, 57), at('palm', 2.4, 74), at('palm', 1.4, 82),
    at('searock', 97, 23), at('skiff', 96, 12), at('rock', 97, 38), at('rock', 98, 62), at('searock', 97, 84),
    at('skiff', 24, 92), at('searock', 9, 95), at('rock', 37, 90), at('skiff', 72, 91), at('searock', 86, 97), at('rock', 62, 95), at('rock', 31, 98),
  ].sort((a, b) => a[2] - b[2]);
}

const bench = on(parkPixel, 42.4, 41, 48, 32);
const cone = (random: () => number): Step[] => [
  { ms: 4200 + random() * 2000, look: 'stand', tuck: 6, face: 'south', move: 'munch', feeling: '🍦' },
  random() < 0.5
    ? { ms: 1700, look: 'stand', tuck: 6, face: 'south', move: 'shiver', feeling: '🥶' }
    : { ms: 1300, look: 'stand', tuck: 6, face: 'south', move: 'giggle', feeling: '😋' },
  { ms: 3600 + random() * 2500, look: 'stand', tuck: 6, face: 'south', move: 'munch', feeling: '🍦' },
];
// A long wait, a big tug, and usually something nobody wanted.
const fish = (face: 'east' | 'west') => (random: () => number): Step[] => {
  const boot = random() < 0.6;
  return [
    { ms: 5200 + random() * 4000, look: 'sit', face, feeling: '🎣' },
    { ms: 1500, look: 'sit', face, move: 'nod', feeling: 'sleepy' },
    { ms: 460, look: 'stand', face, move: 'startle', feeling: 'oh' },
    { ms: 2100, look: 'stand', face, move: 'wobble', feeling: '🎣' },
    { ms: 1500, look: 'stand', face, move: 'hop', feeling: boot ? '🥾' : pick(random, ['🐟', '🐠', '🐙']), spark: true },
    boot ? { ms: 1500, look: 'stand', face: 'south', move: 'shrink', feeling: '😑' } : { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '🤩' },
  ];
};
const wave = { x: 57, y: 57.6 };
// Legs stay under water.
const swim = (x: number, y: number) => (random: () => number): Step[] => [
  { ms: 900, look: 'walk', face: 'east', to: { x: 59.6, y: 57.8 }, tuck: 5 },
  { ms: 1500, look: 'walk', face: 'east', to: { x, y }, tuck: 8 },
  { ms: 5200 + random() * 3000, look: 'stand', face: 'south', tuck: 9, move: 'sway' },
  { ms: 1400, look: 'stand', face: 'south', tuck: 9, move: 'hops', feeling: pick(random, ['💦', '🤩', '😆']) },
  { ms: 3600 + random() * 2500, look: 'stand', face: 'west', tuck: 9, move: 'sway' },
  { ms: 1900, look: 'walk', face: 'west', to: wave, tuck: 8 },
  { ms: 1100, look: 'stand', face: 'south', move: 'shiver', feeling: '💦' },
];
const volley = (face: 'north' | 'south', first: boolean) => (random: () => number): Step[] => {
  const hit: Step[] = [{ ms: 620, look: 'stand', face, move: 'hop', feeling: '🏐' }, { ms: 900 + random() * 500, look: 'stand', face }];
  return [
    ...(first ? [] : [{ ms: 700, look: 'stand', face } as Step]), ...hit, ...hit, ...hit,
    ...(random() < 0.4 ? [{ ms: 1500, look: 'stand', face, move: 'flop', feeling: '😵' } as Step] : []), ...hit, ...hit,
    { ms: 1300, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🎉', '😤', '😆']) },
  ];
};
const guard = on(parkPixel, 60.4, 71.4, 48, 64);
const lookout = (random: () => number): Step[] => [
  { ms: 700, look: 'walk', face: 'north', to: guard(24, 42) },
  { ms: 5000 + random() * 2500, look: 'stand', face: 'south', tuck: 7, feeling: '🔭' },
  { ms: 1500, look: 'stand', face: 'east', tuck: 7, move: 'hops', feeling: '📣' },
  { ms: 3600 + random() * 2500, look: 'stand', face: 'south', tuck: 7, move: 'nod', feeling: 'sleepy' },
  { ms: 460, look: 'stand', face: 'south', tuck: 7, move: 'startle', feeling: '😳' },
  { ms: 700, look: 'walk', face: 'south', to: guard(24, 66) },
];
const drink = (random: () => number): Step[] => [
  { ms: 3600 + random() * 2000, look: 'stand', face: 'north', tuck: 5, move: 'munch', feeling: '🍹' },
  { ms: 1400, look: 'stand', face: 'south', tuck: 5, move: 'giggle', feeling: pick(random, ['😆', '🥴', 'love']) },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'north', tuck: 5, move: 'sway', feeling: 'music' },
];

const spots: Spot[] = [
  { id: 'ice cream bench', shared: true, seats: [{ ...bench(13, 28), steps: cone }, { ...bench(35, 28), steps: cone }] },
  { id: 'fishing end', shared: true, quiet: true, seats: [{ x: 61, y: 40, steps: fish('west') }, { x: 65, y: 40.6, steps: fish('east') }] },
  { id: 'swimming', shared: true, seats: [{ ...wave, steps: swim(65, 56.9) }, { ...wave, y: 59, steps: swim(69.6, 61) }] },
  { id: 'sunbeds', shared: true, quiet: true, seats: [{ x: 45, y: 62.3, steps: nap }, { x: 54.2, y: 62.3, steps: lounge(4) }] },
  { id: 'beach bar', shared: true, seats: [{ x: 25, y: 58.2, steps: drink }, { x: 28.4, y: 58.2, steps: drink }] },
  { id: 'volleyball', shared: true, seats: [{ x: 16, y: 62.6, steps: volley('south', true) }, { x: 16, y: 69, steps: volley('north', false) }] },
  { id: 'sandcastle', shared: true, seats: [{ x: 22.8, y: 76.8, steps: play('east', '🏰') }, { x: 33.2, y: 76.6, steps: play('west', '🐚') }] },
  { id: 'lifeguard', quiet: true, seats: [{ ...guard(24, 66), steps: lookout }] },
];

export const pier: Outdoor = { pieces, life, border, ground, spots };
