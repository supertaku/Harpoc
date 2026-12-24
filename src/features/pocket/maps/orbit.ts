import { glass, oval, slab, strip, type Point } from '../strips';
import { dine, on, parkPixel, pick, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Orbit station: one big deck drifting through space, with a glass bridge at each way out.

const deck: Point[] = [[17, 17], [83, 17], [96, 30], [96, 74], [86, 87], [14, 87], [4, 74], [4, 30]];
const rows = [35.4, 39.8, 44.2], columns = [11, 16.6, 22.2, 27.8];
const ground = [
  slab('glass', [-3, -3], [103, -3], [103, 103], [-3, 103]),
  glass(8, [50, -4], [50, 24]), glass(8, [50, 80], [50, 104]), glass(8, [-4, 50], [10, 50]), glass(8, [90, 50], [104, 50]),
  // Planets
  oval('clay', 38, 7, 6, 2.8), oval('track', 38, 7, 9.4, 1.3, 0.5), oval('grass', 63, 94, 5, 2.4), oval('road', 97, 14, 4, 1.9), oval('track', 5, 88, 3.4, 1.6),
  slab('stone', ...deck),
  strip('glass', 0.6, deck, true),
  glass(5, [50, 18], [50, 87]), glass(5, [5, 50], [95, 50]),
  slab('road', [7, 30.8], [31.6, 30.8], [31.6, 45.8], [7, 45.8]),
  oval('stone', 50, 50, 17, 8.4), oval('glass', 50, 50, 17, 8.4, 0.8), oval('glass', 50, 50, 8, 3.9, 0.6),
  oval('road', 21, 67, 14, 7.2), oval('track', 21, 67, 12, 6.1, 0.3),
  strip('stone', 1.3, [[18, 64.6], [18, 69.4]]), strip('stone', 1.3, [[24, 64.6], [24, 69.4]]), strip('stone', 1.3, [[18, 67], [24, 67]]),
  oval('grass', 79, 69, 13.4, 9), oval('glass', 79, 69, 13.4, 9, 0.8),
  oval('glass', 58, 70, 7, 3.6),
];

const pieces: Piece[] = [
  // Tower
  at('building.town.radome', 68, 37), at('dish', 83.6, 36.6), at('dish', 91, 39), at('antenna', 80, 41.4), at('air', 59, 24), at('vent', 78, 28), at('air', 84, 28),
  // Solar field
  at('building.town.power', 24, 28.6), ...rows.flatMap((y) => row('solar', y, columns)), at('antenna', 33.6, 32.4), at('vent', 36, 27.6), at('bucket', 32.8, 43),
  // Middle
  ...row('benchlong', 40.4, [41, 58.6]), ...row('citylight', 58.6, [35, 65]), ...row('citylight', 42.4, [35, 65]), ...[42.8, 60].flatMap((y) => row('topiary', y, [45.4, 54.6])), ...row('yellow', 47.2, [36.4, 63.6]),
  // Landing pad
  at('goods', 10, 59.6), at('cone', 34.4, 61.8), at('cone', 34.4, 73.8), at('signal', 37, 69), at('citylight', 20, 78.6), at('goods', 28, 80),
  // Glass garden
  at('building.town.glasshouse', 79, 65.6), ...row('orchid', 72.6, [70, 74.4, 83.6, 88]), ...row('sedum', 75.6, [74.4, 83.6]), at('urn', 68, 67.8), at('urn', 90, 67.8), at('watering', 79, 69.4),
  ...row('topiary', 61.4, [67, 91]),
  // Moon café
  at('furniture.indoor.cafe.chair.east', 34.3, 79.4), at('furniture.indoor.cafe.chair.west', 41.7, 79.4), at('furniture.indoor.table.check', 38, 80.2),
  at('citylight', 45.6, 83), at('citylight', 54.4, 83), at('vent', 64, 82.4), at('air', 70, 83),
];

const life: Piece[] = [
  ['robot', 58, 55, 32 * parkPixel.x],
  ['carrier', 21, 65.4, 48 * parkPixel.x],
  ['carrier', 88, 47.4, 48 * parkPixel.x],
  ['robot', 63, 79.4, 32 * parkPixel.x],
  ['butterflyblue', 72.6, 69, 16 * parkPixel.x],
];

/** Satellites and little rocks out in space, with a gap at each way out. */
function border(): Piece[] {
  const satellite = (x: number, y: number) => [at('solar', x - 7, y - 0.6), at('solar', x + 7, y - 0.6), at('dish', x, y)];
  const rocks = Array.from({ length: 44 }, (_, i) => at('pebble', (i * 37) % 101, i % 2 ? (i * 13) % 14 + 1 : 88 + ((i * 7) % 13)));
  const sides = [24, 28, 76, 82].flatMap((y, i) => [at('pebble', 1 + i * 0.8, y), at('pebble', 99 - i * 0.8, y + 1.4)]);
  return [...rocks.filter(([, x]) => Math.abs(x - 50) > 7), ...sides,
    ...satellite(16, 9.6), ...satellite(80, 7.4), ...satellite(20, 96.6), ...satellite(82, 95.4),
    ...row('antenna', 34, [2, 98]), ...row('antenna', 66, [2, 98]),
  ].sort((a, b) => a[2] - b[2]);
}

// No weight at all: up, over, and gently down again.
const float = (x: number, y: number) => (random: () => number): Step[] => [
  { ms: 700, look: 'stand', face: 'south', move: 'shrink' },
  { ms: 2400, look: 'stand', face: 'south', to: { x, y: y - 3.4 }, feeling: '😮' },
  { ms: 2600 + random() * 1500, look: 'stand', spin: true, move: 'wobble' },
  { ms: 1800, look: 'stand', face: 'south', to: { x: x + (random() < 0.5 ? 2 : -2), y: y - 4.6 }, move: 'sway', feeling: pick(random, ['🪐', '🤩', '🙃']) },
  { ms: 2600, look: 'stand', face: 'south', to: { x, y } },
  { ms: 1200, look: 'stand', face: 'south', move: 'wobble', feeling: '😵' },
];
// Copies the robot, which copies back.
const robot = (face: 'east' | 'west') => (random: () => number): Step[] => [
  { ms: 1500 + random() * 700, look: 'stand', face, feeling: '👋', move: 'hops' },
  { ms: 1700, look: 'stand', face, move: 'wobble', feeling: '🤖' },
  { ms: 1700, look: 'stand', spin: true, move: 'wobble' },
  { ms: 1700, look: 'stand', face, move: 'wobble', feeling: '🤖' },
  { ms: 1300, look: 'stand', face, move: 'giggle', feeling: pick(random, ['😆', 'love']) },
];
const polish = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'giggle', feeling: '🧽' },
  { ms: 1100, look: 'walk', face: 'east', to: { x: 27.6, y: 45.4 } },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'giggle', feeling: '🧽' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hop', feeling: '😎', spark: true },
  { ms: 1100, look: 'walk', face: 'west', to: { x: 22, y: 45.4 } },
];
// Somebody waves from up there.
const visitor = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north', feeling: '🛸' },
  { ms: 460, look: 'stand', face: 'north', move: 'startle', feeling: 'oh' },
  { ms: 1500, look: 'stand', face: 'north', move: 'shiver', feeling: '👽' },
  { ms: 1650, look: 'stand', face: 'north', move: 'hops', feeling: '👋' },
  { ms: 1300, look: 'stand', face: 'south', move: 'giggle', feeling: pick(random, ['😆', '🤩', '😳']) },
];
const garden = (random: () => number): Step[] => [
  { ms: 3000 + random() * 1800, look: 'stand', face: 'north', move: 'munch', feeling: '💧' },
  { ms: 1500, look: 'stand', face: 'north', feeling: '🌱' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hop', feeling: '🌸', spark: true },
  { ms: 2600 + random() * 1500, look: 'sit', face: 'west', feeling: '😌' },
];
const stars = (random: () => number): Step[] => [
  { ms: 4200 + random() * 2500, look: 'stand', tuck: 6, face: 'south', feeling: '🔭' },
  { ms: 1300, look: 'stand', tuck: 6, face: 'south', move: 'giggle', feeling: pick(random, ['🌠', '🪐', '☄️']) },
  { ms: 4200 + random() * 2500, look: 'stand', tuck: 6, face: 'south', move: 'nod', feeling: 'sleepy' },
];
const benches = [on(parkPixel, 41, 40.4, 48, 32), on(parkPixel, 58.6, 40.4, 48, 32)] as const;

const spots: Spot[] = [
  { id: 'weightless', shared: true, seats: [{ x: 55.6, y: 70.6, steps: float(55.6, 70.6) }, { x: 60.6, y: 71.4, steps: float(60.6, 71.4) }] },
  { id: 'robot', shared: true, seats: [{ x: 54, y: 55.4, steps: robot('east') }, { x: 62, y: 55.6, steps: robot('west') }] },
  { id: 'solar polish', seats: [{ x: 22, y: 45.4, steps: polish }] },
  { id: 'landing pad', shared: true, seats: [{ x: 18.4, y: 70.6, steps: visitor }, { x: 24.4, y: 71, steps: visitor }] },
  { id: 'glass garden', shared: true, quiet: true, seats: [{ x: 72.2, y: 73.8, steps: garden }, { x: 86, y: 73.8, steps: garden }] },
  { id: 'star bench', shared: true, quiet: true, seats: [{ ...benches[0](13, 28), steps: stars }, { ...benches[0](35, 28), steps: stars }] },
  { id: 'planet bench', quiet: true, seats: [{ ...benches[1](24, 28), steps: stars }] },
  { id: 'moon café', shared: true, quiet: true, seats: [{ x: 34.3, y: 79.2, steps: dine('east', 'meal') }, { x: 41.7, y: 79.2, steps: dine('west', 'pasta') }] },
];

export const orbit: Outdoor = { pieces, life, border, ground, spots };
