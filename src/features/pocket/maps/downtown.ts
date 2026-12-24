import { oval, road, strip, type Point } from '../strips';
import { dine, lounge, on, parkPixel, pick, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Downtown: two streets with a fountain square between them. Cars stay on the road and people get the rest.

const streets = [32.4, 64];
const along = (y: number): Point[] => [[-6, y], [106, y]];
const crossing = (y: number) => [45.8, 47.9, 50, 52.1, 54.2].map((x) => strip('stone', 0.8, [[x, y - 1.8], [x, y + 1.8]]));
const ground = [
  ...streets.map((y) => strip('stone', 16, along(y))),
  ...streets.map((y) => road(12, ...along(y))),
  strip('path', 6, [[50, 18], [50, 28]]),
  strip('path', 6, [[50, 68.6], [50, 92]]),
  strip('path', 5, [[-4, 79.4], [104, 79.4]]),
  strip('path', 5, [[-4, 50], [104, 50]]),
  strip('path', 6, [[50, 37], [50, 60]]),
  oval('path', 50, 47.6, 21, 9),
  oval('stone', 50, 47.6, 17, 7.2, 0.5),
  ...streets.flatMap(crossing),
];

const cafe = (x: number, y: number): Piece[] => [
  at('furniture.indoor.cafe.chair.east', x - 3.7, y - 0.8), at('furniture.indoor.cafe.chair.west', x + 3.7, y - 0.8), at('furniture.indoor.table.check', x, y),
];
const pieces: Piece[] = [
  // Shop fronts
  at('building.town.foodshop', 10, 24.6), at('building.town.hardware', 29.4, 24.6), at('building.town.post', 67, 24.6), at('building.town.bread', 87.4, 24.6),
  at('news', 41, 24.7), at('bluebox', 58, 24.7), at('topiary', 43.4, 24.6), at('topiary', 56.6, 24.6), at('fruit', 19.4, 24.7),
  // First street
  at('bus', 25, 35), at('taxi', 73, 32), at('car', 8.4, 32), at('carblue', 90, 32), at('carred', 82, 34.9),
  at('busstop', 25, 40.6), at('sign', 32.6, 40), at('signal', 43, 37), at('citylight', 57.4, 37.2), at('citylight', 11, 37.2), at('citylight', 88, 37.2), at('hydrant', 70, 37),
  // Fountain square
  ...row('benchlong', 45.6, [38.4, 61.6]), ...row('planter', 45.8, [32.4, 67.6]), ...row('yellow', 41.6, [40, 60]), ...row('citylight', 55.6, [37, 63]),
  ...row('pear', 45, [6.4, 16.6]), at('bush', 11.4, 45.6), ...row('elm', 58.4, [8, 18]), at('hedgegreen', 24.6, 58.2), at('phone', 28, 55.8), at('amp', 41.8, 56.4),
  // Coffee corner
  at('building.town.coffee', 88, 47.4), ...cafe(76, 45), ...cafe(76, 56.6), at('umbrella', 85, 58), at('menu', 79.4, 47.4), at('planter', 92, 57.4), at('rosepot', 70, 58.4),
  // Second street
  at('car', 26, 63.6), at('taxi', 68, 63.6), at('carred', 14, 66.4), at('carred', 86, 66.4),
  at('signal', 43, 69.4), ...row('citylight', 69.4, [22, 57.4, 78]), at('hydrant', 38, 69), at('mailbox', 62, 69),
  // Second row of shops
  at('building.town.gym', 12, 76.6), at('building.town.parlor', 32, 76.6), at('building.town.glasshouse', 69, 76.6), at('truck', 89, 77),
  at('menu', 41.6, 77), at('florist', 58, 77.4), at('seaseat', 81, 78), at('bin', 97.4, 77.6), ...row('topiary', 77.4, [21.6, 79.6]),
  ...row('pear', 84.4, [8, 24, 76, 92]), ...row('hedgegreen', 84, [16, 34, 40, 60, 66, 84]),
];

const bus = on(parkPixel, 25, 35, 112, 64);
const busDoor = bus(68, 0).x;
const life: Piece[] = [
  ['bigfountain', 50, 45.6, 64 * parkPixel.x],
  ['busdoor', busDoor, 35, 40 * parkPixel.x],
  ['guitar', 38, 56.6, 32 * parkPixel.x],
  ['pigeon', 57, 53.4, 16 * parkPixel.x],
  ['pigeon', 60, 54.4, 16 * parkPixel.x],
  ['pigeon', 59, 52.4, 16 * parkPixel.x],
  ['cat', 45, 78, 48 * parkPixel.x],
];

/** Tall houses behind the shops and across the road, with a gap at each way out. */
function border(): Piece[] {
  return [
    at('building.town.hotel', 13, 19), at('building.town.office', 40, 14), at('building.town.flats', 71, 18), at('building.town.brick', 57, 11.8), at('building.town.loft', 96, 19.4),
    ...[38, 60.4].flatMap((y) => row('planter', y, [2.4, 97.6])), ...row('citylight', 47, [1.6, 98.4]), ...row('citylight', 70, [2, 98]), ...row('topiary', 57, [2, 98]),
    at('building.town.mall', 20, 101.4), at('building.town.loft', 79, 105.4), ...row('citylight', 88, [43, 57]), ...row('elm', 90.4, [2, 60]), at('elm', 98, 90.4),
  ].sort((a, b) => a[2] - b[2]);
}

const benches = [on(parkPixel, 38.4, 45.6, 48, 32), on(parkPixel, 61.6, 45.6, 48, 32)] as const;
const shelter = on(parkPixel, 25, 40.6, 80, 48);
// Waits, checks the time, goes for a ride and comes back happy.
const ride = (random: () => number): Step[] => [
  { ms: 3000 + random() * 2500, look: 'phone', face: 'south' },
  { ms: 1100, look: 'stand', face: 'north', move: 'hops', feeling: '🚌' },
  { ms: 1500, look: 'walk', face: 'east', to: { x: busDoor, y: 36.9 } },
  { ms: 500, look: 'walk', face: 'north', to: { x: busDoor, y: 35 }, tuck: 6 },
  { ms: 3400 + random() * 2000, look: 'stand', face: 'south', tuck: 31 },
  { ms: 600, look: 'walk', face: 'south', to: { x: busDoor, y: 36.9 } },
  { ms: 1300, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🤩', '🥳', '😵']) },
  { ms: 1400, look: 'walk', face: 'west', to: { x: shelter(24, 0).x, y: 41.6 } },
];
const wish = (random: () => number): Step[] => [
  { ms: 1800 + random() * 900, look: 'stand', face: 'north', move: 'nod', feeling: '🙏' },
  { ms: 620, look: 'stand', face: 'north', move: 'sneeze', feeling: '🪙' },
  { ms: 1200, look: 'stand', face: 'north', feeling: '💦' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['✨', '🌈', '🍀']), spark: true },
];
// Nose against the glass, then the same pose as whatever is inside.
const shop = (thing: string) => (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north', move: 'munch' },
  { ms: 1500, look: 'stand', face: 'north', move: 'hops', feeling: thing },
  { ms: 1300, look: 'stand', face: 'south', move: 'shrink', feeling: '💸' },
  { ms: 1800, look: 'stand', face: 'north', move: 'sway', feeling: 'love' },
];
const dance = (random: () => number): Step[] => [
  { ms: 3600 + random() * 1500, look: 'stand', face: 'west', move: 'sway', feeling: 'music' },
  { ms: 1760, look: 'stand', spin: true, move: 'hops', feeling: '🤩' },
  { ms: 3600 + random() * 1500, look: 'stand', face: 'south', move: 'sway', feeling: 'music' },
  { ms: 1200, look: 'stand', face: 'west', move: 'hops', feeling: '👏' },
];
const hotdog = (random: () => number): Step[] => [
  { ms: 1500, look: 'stand', face: 'north', feeling: '🤤' },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'south', move: 'munch', feeling: '🌭' },
  { ms: 1300, look: 'stand', face: 'south', move: 'shrink', feeling: '😳' },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'south', move: 'munch', feeling: '🌭' },
  { ms: 900, look: 'stand', face: 'south', move: 'hop', feeling: '😌' },
];
const call = (random: () => number): Step[] => [
  { ms: 3600 + random() * 2000, look: 'phone', face: 'south' },
  { ms: 1500, look: 'phone', face: 'south', move: 'giggle', feeling: pick(random, ['😂', '😮', 'love']) },
  { ms: 3600 + random() * 2000, look: 'phone', face: 'south' },
];
const crumbs = (random: () => number): Step[] => [
  { ms: 3000 + random() * 1800, look: 'sit', face: 'east', move: 'munch', feeling: '🍞' },
  { ms: 1500, look: 'sit', face: 'east', move: 'giggle', feeling: '🐦' },
  { ms: 460, look: 'stand', face: 'east', move: 'startle', feeling: 'oh' },
  { ms: 1300, look: 'stand', face: 'south', move: 'shrink', feeling: '💩' },
];

const spots: Spot[] = [
  { id: 'bus stop', shared: true, seats: [{ x: shelter(24, 0).x, y: 41.6, steps: ride }, { ...shelter(56, 42), steps: lounge(6) }] },
  { id: 'fountain wish', seats: [{ x: 47, y: 47.2, steps: wish }] },
  { id: 'fountain benches', shared: true, quiet: true, seats: [{ ...benches[0](13, 28), steps: lounge(6) }, { ...benches[0](35, 28), steps: lounge(6) }, { ...benches[1](24, 28), steps: lounge(6) }] },
  { id: 'street music', shared: true, seats: [{ x: 43.6, y: 56.8, steps: dance }, { x: 46.6, y: 58.2, steps: dance }] },
  { id: 'pigeons', seats: [{ x: 54, y: 54, steps: crumbs }] },
  { id: 'coffee table', shared: true, quiet: true, seats: [{ x: 72.3, y: 44, steps: dine('east', 'pasta') }, { x: 79.7, y: 44, steps: dine('west', 'salad') }] },
  { id: 'phone box', seats: [{ x: 28, y: 56.2, steps: call }] },
  { id: 'shop windows', seats: [{ x: 8, y: 26.8, steps: shop('🍍') }, { x: 90, y: 26.8, steps: shop('🥐') }] },
  { id: 'hot dogs', seats: [{ x: 88, y: 78.2, steps: hotdog }] },
];

export const downtown: Outdoor = { pieces, life, border, ground, spots };
