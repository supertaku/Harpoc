import { oval, trail } from '../strips';
import { lounge, nap, on, parkPixel, pick, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';
import { glow, live, woods } from './woods';

// Moonlit sanctuary: a calm place. An old house, a lawn to watch the stars from, a fountain between candles, and a pond.

const ground = [
  oval('water', 78, 74, 12, 4),
  trail(4.4, [50, 18], [52, 26], [50, 34], [50, 46]),
  trail(4.4, [-2, 50], [12, 50.6], [30, 49], [42, 50]),
  trail(4.4, [102, 50], [88, 49], [70, 51], [58, 50]),
  trail(4.4, [50, 54], [50, 60], [50, 64]),
  trail(4.4, [50, 76], [48, 82], [50, 92]),
  trail(3.8, [22.6, 41], [23, 45], [26, 49]),
  trail(3.4, [50, 38], [58, 40], [64, 38]),
  trail(3.4, [42, 70], [32, 71], [24, 70]),
  trail(3.4, [57, 70], [68, 69], [76, 68.6]),
  oval('grass', 77, 34, 16, 7),
  oval('path', 50, 50, 11, 5),
  oval('stone', 50, 70, 15, 6.6),
  oval('grass', 20, 70, 13, 5.4),
];

// Candles stand beside the ways to the house and to the fountain.
const candles = [[18, 43], [27, 43.4], [34, 51.6], [40, 46.8], [54.6, 57], [45.4, 57], [54.6, 61.4], [45.4, 61.4], [60.4, 46.8], [66, 53.4], [46.4, 40], [54, 35.4], [55.6, 28]] as const;
const stands = [[37, 68], [63, 68], [40, 74.4], [60, 74.4]] as const;

const pieces: Piece[] = [
  at('building.town.sanctuary', 26, 40.6), at('lanternpost', 45.6, 36), ...row('topiary', 41.6, [12.4, 36.6]),
  ...candles.map(([x, y]) => glow(x, y)), ...stands.map(([x, y]) => glow(x, y - 1.6)), glow(14, 67), glow(26, 67),
  // Stargazing lawn
  at('bluerug', 71, 33), at('bluerug', 81, 30.4), at('bagblue', 80, 37.4), at('bagpink', 84.6, 37.4), at('basket', 75.4, 33.2),
  at('bluebells', 64, 30), at('violets', 91, 32), at('violets', 69, 40.6), at('bluebells', 88, 40.6), at('stump', 91, 38),
  // Fountain
  at('prop.bench.wood', 40, 66.6), at('prop.bench.wood', 60, 66.6),
  // Quiet garden
  at('mosslog', 20, 73.6), at('violets', 12, 74), at('violets', 27, 74.4), at('bluebells', 11, 67), at('bluebells', 29, 66.4), at('stoneangel', 20, 67),
  // Pond
  at('lilies', 73, 72.6), at('pads', 80, 74.4), at('lilies', 84, 74), at('reed', 67.4, 76.6), at('reed', 88.6, 76.6), at('granite', 91, 72.4), at('benchlong', 76, 67.4), at('hedgegreen', 69.6, 67.2), at('hedgegreen', 82.4, 67.2),
  // Trees and flowers
  at('pine', 7, 46), at('spruce', 13, 46.6), at('pine', 92, 46), at('spruce', 87, 45.4), at('pine', 34, 57), at('spruce', 9, 60), at('pine', 13, 62), at('spruce', 90, 60), at('pine', 84, 61.4),
  at('pine', 36, 82), at('spruce', 30, 80.6), at('pine', 20, 82), at('spruce', 61, 82), at('pine', 67, 82.6), at('pine', 80, 83),
  at('violets', 24, 57), at('bluebells', 72, 58), at('orchid', 62, 57.6), at('orchid', 39, 80), at('violets', 65, 78.6), at('mushbrown', 78, 61), at('mushtall', 28, 60.6),
];

const life: Piece[] = [
  live('moonfountain', 50, 72.4), ...candles.map(([x, y]) => live('candle', x, y)), ...stands.map(([x, y]) => live('candelabra', x, y)),
  live('candle', 14, 67.6), live('candle', 26, 67.6), live('ghost', 32, 78), live('violin', 57, 78), live('cat', 41, 41), live('butterflyblue', 66, 32), live('frog', 71, 78.6),
];

const look = (ms: number, more: Partial<Step> = {}): Step => ({ ms, look: 'stand', face: 'north', ...more });

// Looking up, until a star falls.
const stars = (face: Step['face']) => (random: () => number): Step[] => [
  { ms: 3800 + random() * 2500, look: 'sit', face }, { ms: 1700, look: 'sit', face, feeling: pick(random, ['🌙', '⭐', '🪐']) }, { ms: 3400 + random() * 2500, look: 'sit', face },
  { ms: 1500, look: 'sit', face, feeling: '🌠', spark: true }, { ms: 2600, look: 'sit', face, feeling: pick(random, ['love', '🙏', '😌']) },
];
// One candle after the other, and a wish at the last.
const light = (random: () => number): Step[] => [
  ...[[47, 61.6], [47, 57.2]].flatMap(([x, y]): Step[] => [{ ms: 1500, look: 'walk', face: 'north', to: { x: x!, y: y! } }, look(1700, { face: 'west', feeling: '🕯️' }), look(700, { face: 'west', move: 'nod' })]),
  { ms: 1000, look: 'walk', face: 'east', to: { x: 53, y: 57.2 } }, look(1700, { face: 'east', feeling: '🕯️' }), { ms: 1500, look: 'walk', face: 'south', to: { x: 53, y: 61.6 } },
  look(1700, { face: 'east', feeling: '🕯️' }), look(2200, { face: 'south', feeling: pick(random, ['😌', '✨', 'love']) }),
];
const breathe = (random: () => number): Step[] => [
  { ms: 3600, look: 'sit', face: 'south' }, ...times(2, (): Step[] => [{ ms: 2400, look: 'sit', face: 'south', move: 'stretch' }, { ms: 2600, look: 'sit', face: 'south', feeling: '😌' }]),
  { ms: 2400 + random() * 2000, look: 'sit', face: 'south', feeling: '🍃' },
];
// The ghost is friendly. It takes a moment to notice.
const haunt = (random: () => number): Step[] => [
  look(1800, { face: 'west' }), look(1500, { face: 'east', feeling: 'what' }), look(460, { face: 'east', move: 'startle', feeling: '👻' }), look(1500, { face: 'west', move: 'shrink', feeling: '🙈' }),
  look(1400, { face: 'east' }), look(1500, { face: 'east', feeling: '👋', move: 'hop' }), look(1700, { face: 'east', move: 'giggle', feeling: pick(random, ['love', '😊', '🤝']) }),
];
const wish = (random: () => number): Step[] => [
  look(2200), look(900, { move: 'hop', feeling: '🪙' }), look(3400 + random() * 2000, { feeling: '🙏' }), look(1500, { face: 'south', feeling: '✨', spark: true }),
];

const seats = (x: number, y: number) => { const bench = on(parkPixel, x, y, 32, 32); return [{ ...bench(9, 28), steps: lounge(6) }, { ...bench(23, 28), steps: lounge(6) }]; };
const long = on(parkPixel, 76, 67.4, 48, 32);
const spots: Spot[] = [
  { id: 'stargazing', shared: true, quiet: true, seats: [
    { x: 69.6, y: 32.4, steps: stars('east') }, { x: 72.6, y: 32.4, steps: stars('west') }, { x: 81, y: 29.8, steps: stars('north') },
  ] },
  { id: 'sleeping bags', shared: true, quiet: true, seats: [{ x: 80, y: 37.1, steps: nap }, { x: 84.6, y: 37.1, steps: nap }] },
  { id: 'fountain bench', shared: true, quiet: true, seats: seats(40, 66.6) },
  { id: 'pond bench', shared: true, quiet: true, seats: [{ ...long(14, 28), steps: lounge(6) }, { ...long(34, 28), steps: lounge(6) }] },
  { id: 'candles', quiet: true, seats: [{ x: 47, y: 63.4, steps: light }] },
  { id: 'quiet garden', quiet: true, seats: [{ x: 20, y: 70, steps: breathe }] },
  { id: 'fountain', quiet: true, seats: [{ x: 50, y: 73.6, steps: wish }] },
  { id: 'ghost', seats: [{ x: 27, y: 78, steps: haunt }] },
];

const border = () => woods(['pine', 'spruce', 'pine', 'pine', 'spruce'], (x, y) => y > 14 && y < 42 && x < 47, [4, 6.6, 9.2, 11.8, 14.4, 17, 19.6, 86, 88.6, 91.2, 93.8, 96.4, 99, 101.6]);

export const sanctuary: Outdoor = { pieces, life, border, ground, spots };
