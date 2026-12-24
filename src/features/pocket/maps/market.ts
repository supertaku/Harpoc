import { bend, lane, oval, slab, trail } from '../strips';
import { dine, lounge, on, parkPixel, pick, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';
import { live, woods } from './woods';

// Market day: shops along the top, two rows of stalls with an aisle between them, and a food square around the fountain.

const ground = [
  trail(4.4, [84, 50], [91, 43], [90, 34]),
  trail(4.4, [16, 50], [9, 43], [10, 34]),
  bend('path', 4.4, [16, 51], [9, 57], [9, 65], [22, 70]),
  bend('path', 4.4, [84, 51], [91, 57], [91, 65], [78, 70]),
  lane(9, [50, 18], [50, 46]),
  slab('stone', [2, 31.6], [98, 31.6], [98, 36.2], [2, 36.2]),
  lane(8, [-2, 50], [102, 50]),
  slab('path', [18, 45], [82, 45], [82, 54.6], [18, 54.6]),
  lane(9, [50, 54], [50, 92]),
  oval('stone', 50, 68.4, 32, 10.8),
];

const pieces: Piece[] = [
  // Shops
  ...row('elm', 27, [41, 57.6]), at('oakwide', 5, 25), at('pear', 78.6, 28), at('oakwide', 24, 24.6),
  at('building.town.foodshop', 14, 32), at('building.town.bread', 32, 32), at('market', 69, 32), at('building.town.parlor', 87, 32),
  ...row('planter', 32.9, [23.2, 41.4, 60, 78]), at('menu', 24, 34), at('bin', 44.6, 33.6),
  ...row('citylight', 37.8, [21.6, 42.6, 57.4, 78.4]),
  // First row: fruit, flowers and sweets
  at('vegcart', 24, 45), at('fruit', 32.4, 45), at('blooms', 41.2, 45.8), at('candy', 59, 45), at('sweets', 67.4, 45), at('kiosk', 75, 45),
  at('seedlings', 18, 45), at('boxes', 81, 45.2), ...row('pot', 45.8, [36.8, 45.6]),
  // Second row: warm food, facing the square
  at('fries', 24, 57.6), at('soup', 32.4, 57.6), at('lemonade', 40.4, 57.6), at('sodas', 60, 57.6), at('berrycart', 68.4, 57.6), at('goods', 77, 57.6),
  at('menu', 28.2, 57.8), at('barrel', 44, 57.8), at('barrel', 72.6, 57.8), at('cart', 18, 57.6),
  // Food square
  at('burger', 31, 66.6), ...row('stool', 66.4, [28.5, 33.5]), at('burger', 61, 66.6), ...row('stool', 66.4, [58.5, 63.5]),
  at('pizzabox', 39, 73.4), ...row('stool', 73.2, [36.5, 41.5]), at('prop.bench.wood', 70, 70), at('rosepot', 75.4, 70),
  at('wagon', 62, 74.6), at('tacos', 20, 79.4), at('pizza', 80, 79.2), at('menu', 30.4, 79.6), at('bin', 71, 79.4),
  ...row('citylight', 63.6, [23, 77]), ...row('citylight', 80.4, [41, 59]), ...row('rosepot', 80.4, [36.6, 63.4]),
  // Garden corner and deliveries
  at('elm', 8, 73), at('flowercart', 15.4, 61.6), ...row('sunflower', 64, [14.6, 16.8]), at('hedgegreen', 16, 66),
  at('elm', 93.4, 74), at('boxes', 84.6, 61.4), at('goods', 85.4, 65.4),
];

const life: Piece[] = [
  live('bigfountain', 50, 71), live('guitar', 43.6, 64.6), live('balloonred', 60.6, 73.4), live('balloonblue', 63, 73),
  live('cat', 36, 36.2), live('pigeon', 55, 75), live('pigeon', 66, 48.6), live('butterflyred', 45, 43),
];

// Tables have a stool on each side.
const lunch = (x: number, food: string, other: string) => [
  { x: x - 2.5, y: 66.1, steps: dine('east', food) }, { x: x + 2.5, y: 66.1, steps: dine('west', other) }];
const look = (ms: number, more: Partial<Step> = {}): Step => ({ ms, look: 'stand', face: 'north', ...more });

const sell = (random: () => number): Step[] => {
  const shop = { look: 'stand', face: 'south', tuck: 12 } as const;
  return [
    { ...shop, ms: 2600, move: 'giggle', feeling: '🍋' },
    { ...shop, ms: 3000 + random() * 2000 },
    ...(random() < 0.5
      ? [{ ...shop, ms: 4200, move: 'nod', feeling: 'sleepy' } as Step, { ...shop, ms: 900, feeling: 'oh' } as Step]
      : [{ ...shop, ms: 2400, move: 'munch', feeling: '😋' } as Step]),
    { ...shop, ms: 2200, move: 'giggle', feeling: pick(random, ['👋', '🍹', '🪙']) },
  ];
};
const juggle = (random: () => number): Step[] => [
  ...['🍎', '🍊', '🍐', '🍎', '🍊', '🍐'].map((feeling): Step => ({ ms: 660, look: 'stand', face: 'south', move: 'hops', feeling })),
  ...(random() < 0.6
    ? [{ ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: '🍉' } as Step, { ms: 1700, look: 'stand', face: 'south', move: 'flop', feeling: '😵' } as Step]
    : [{ ms: 1400, look: 'stand', spin: true, move: 'hops', feeling: '🤩' } as Step]),
  { ms: 1200, look: 'stand', face: 'south', move: 'giggle', feeling: '😅' },
];
const smell = (random: () => number): Step[] => [
  look(1800, { move: 'munch' }), look(1600, { feeling: pick(random, ['🌸', '🌷', '🌼']), move: 'sway' }), look(1500, { move: 'munch' }),
  look(1000, { move: 'shiver', feeling: '😣' }), look(620, { move: 'sneeze', feeling: '🤧', spark: true }), look(1300, { face: 'south', move: 'giggle', feeling: '😅' }),
];
// Nose to the bakery window, first at the bread, then at the cakes.
const windows = (random: () => number): Step[] => [
  look(2600), look(1400, { move: 'hops', feeling: '🤤' }),
  look(900, { look: 'walk', face: 'east', to: { x: 33, y: 33.6 } }), look(2400), look(1300, { move: 'giggle', feeling: pick(random, ['🥐', '🍰', '🥖']) }),
  look(1000, { face: 'south', feeling: '🪙' }), look(1300, { face: 'south', move: 'shrink', feeling: '🥺' }),
];
const taste = (random: () => number): Step[] => [
  look(1600), look(2200, { move: 'munch', feeling: '🍲' }), look(460, { move: 'startle', feeling: '🥵', face: 'south' }),
  { ms: 1500, look: 'stand', spin: true, move: 'hops', feeling: '🔥' }, look(2600 + random() * 1500, { move: 'munch', feeling: '😋' }),
];
// One balloon too many: up it goes, until it pops.
const float = (random: () => number): Step[] => [
  { ms: 1500, look: 'stand', face: 'west', feeling: '🪙' }, { ms: 1100, look: 'stand', face: 'south', move: 'hops', feeling: '🎈' },
  { ms: 2600, look: 'stand', face: 'south', move: 'sway', feeling: '🎈', to: { x: 66.6, y: 71.6 } },
  { ms: 3000 + random() * 1500, look: 'stand', face: 'south', move: 'sway', feeling: '😮', to: { x: 65.8, y: 70.4 } },
  { ms: 420, look: 'stand', face: 'south', feeling: '💥', to: { x: 66.2, y: 75.4 }, rush: true },
  { ms: 1400, look: 'sit', face: 'east', puff: true, feeling: '😵' }, { ms: 900, look: 'stand', face: 'south', move: 'giggle', feeling: '😅' },
];
const wish = (random: () => number): Step[] => [
  look(1500), look(900, { move: 'hop', feeling: '🪙' }), look(3000 + random() * 1500, { feeling: '🙏' }), look(1100, { face: 'south', move: 'hop', feeling: '✨', spark: true }),
];

const bench = on(parkPixel, 70, 70, 32, 32);
const spots: Spot[] = [
  { id: 'lunch', shared: true, seats: lunch(31, 'meal', 'pasta') },
  { id: 'pizza', shared: true, seats: lunch(61, 'pasta', 'salad') },
  { id: 'supper', shared: true, quiet: true, seats: lunch(39, 'meal', 'salad').map((seat) => ({ ...seat, y: 72.9 })) },
  { id: 'lemonade', seats: [{ x: 40.4, y: 57.1, steps: sell }] },
  { id: 'juggling', seats: [{ x: 32.4, y: 47.4, steps: juggle }] },
  { id: 'flowers', seats: [{ x: 41.2, y: 47, steps: smell }] },
  { id: 'bakery', seats: [{ x: 28.6, y: 33.6, steps: windows }] },
  { id: 'soup', seats: [{ x: 33, y: 59, steps: taste }] },
  { id: 'balloons', seats: [{ x: 66.2, y: 75.4, steps: float }] },
  { id: 'fountain', quiet: true, seats: [{ x: 50, y: 72.4, steps: wish }] },
  { id: 'bench', shared: true, quiet: true, seats: [{ ...bench(9, 28), steps: lounge(6) }, { ...bench(23, 28), steps: lounge(6) }] },
];

const border = () => woods(['oakwide', 'elm', 'pear', 'elm', 'oakwide'], (_, y) => y > 20 && y < 34);

export const market: Outdoor = { pieces, life, border, ground, spots };
