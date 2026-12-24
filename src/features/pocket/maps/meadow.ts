import { bend, dock, oval, slab, trail } from '../strips';
import { lounge, on, parkPixel, pick, picnic, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Meadow: a farm in one corner, a striped flower field in the other and a slow river below.

const ground = [
  trail(5, [50, 20], [52, 28], [47.6, 36], [50, 43], [50, 50]),
  trail(4.4, [0, 50], [16, 50.6], [32, 49], [50, 50], [68, 51], [84, 49.4], [100, 50]),
  trail(4, [38, 48.8], [38, 40], [33, 31], [25, 28.4]),
  trail(3.6, [74, 50], [74, 38], [76, 30.4], [81, 27.4]),
  trail(5, [50, 50], [51.6, 58], [50, 66], [50, 76], [51, 84], [50, 90]),
  oval('path', 50, 50, 8, 4),
  slab('clay', [11.6, 32.4], [33, 32.4], [33, 44.6], [11.6, 44.6]),
  bend('water', 9.4, [-4, 69], [16, 67.6], [32, 70], [50, 71], [68, 69.4], [84, 72], [104, 70.4]),
  dock(6, [50, 67.4], [50, 74.8]),
];

const field = (id: string, y: number) => row(id, y, [58, 62, 66, 70, 78, 82, 86, 90]);
const crop = (id: string, y: number) => row(id, y, [13.4, 16.4, 19.4, 25.4, 28.4, 31.4]);
const pieces: Piece[] = [
  // Farm
  at('building.town.farm', 25, 27.6), at('shed', 42, 31), at('gardentools', 6.4, 31.2), at('wagon', 42.4, 36.6), at('watering', 35.4, 42.6),
  ...crop('sunflower', 35.2), ...row('reed', 37.8, [14.4, 18.4, 26.4, 30.4]), ...crop('pumpkin', 41), ...crop('pumpkin', 42.4), ...row('reed', 44.4, [14.4, 18.4, 26.4, 30.4]),
  ...row('fencewood', 45.8, [12.4, 14.85, 17.3, 19.75, 25, 27.45, 29.9, 32.35]), at('applebasket', 9.4, 45.6), at('boxes', 36.6, 46.4),
  // Flower field
  at('building.town.sky', 82, 26.6), ...field('daisies', 32.8), ...field('marigolds', 34.6), ...field('orchid', 36.4), ...field('bluebells', 42.8), ...field('sedum', 44.6), ...field('roses', 46.4),
  at('flowercart', 66, 29.6), at('mailbox', 88.4, 28), at('lanternpost', 78, 48.4), at('lanternpost', 45, 46.8),
  // Shady bench
  at('oakwide', 28.6, 58.6), at('prop.bench.wood', 36.4, 58), at('roses', 20.4, 58.8), at('hedgegreen', 41, 58), at('gardenbird', 44.4, 57.6),
  // Riverbank
  at('sale', 34, 65), at('picnic', 64.6, 64.2), at('elm', 77, 61.4), at('grill', 73, 63.6), at('blossom', 87, 60), at('pear', 92, 66.4), at('pear', 8, 63.6),
  at('reed', 20, 66), at('reed', 41, 68.6), at('reed', 72.6, 68), at('reed', 91, 74.8), at('reed', 10, 72.6), at('rock', 27, 72.2), at('rock', 58, 73.6),
  at('pads', 22, 69.4), at('pads', 25, 70.4), at('lilies', 38, 70.6), at('pads', 62.6, 71), at('lilies', 88, 72.4), at('pads', 13, 69),
  at('lanternpost', 45.6, 67.6), at('lanternpost', 54.4, 76.4),
  // Orchard
  ...row('pear', 80, [60, 71, 82]), ...row('pear', 83.6, [65.4, 76.6]), at('applebasket', 66.2, 77.8), at('wagon', 90, 79.4), at('applebasket', 87.6, 82.4),
  at('log', 38, 78), at('morels', 41.6, 79.4), at('stump', 28, 79.8), at('blossom', 19, 80.4), at('bush', 12, 78), at('orchid', 33, 83), at('elm', 8, 85), at('daisies', 23, 83.4), at('marigolds', 38, 84.4), at('chestnut', 27, 77), at('morels', 24, 78.4), at('pear', 14, 84.6),
];

const life: Piece[] = [
  ['mill', 6, 44, 64 * parkPixel.x],
  ['butterflyblue', 66, 32.6, 16 * parkPixel.x],
  ['butterflyred', 71.4, 39.4, 16 * parkPixel.x],
  ['butterflyblue', 86, 39.6, 16 * parkPixel.x],
  ['butterflyred', 60.4, 42.4, 16 * parkPixel.x],
  ['butterflyred', 31, 63, 16 * parkPixel.x],
  ['frog', 25, 70, 16 * parkPixel.x],
  ['frog', 40.6, 74.6, 16 * parkPixel.x],
  ['trunk', 78, 71.4, 48 * parkPixel.x],
  ['pigeon', 22.4, 47.8, 16 * parkPixel.x],
];

/** Orchards and old trees all around, with a gap at each way out. */
function border(): Piece[] {
  const kinds = ['elm', 'oakwide', 'pear', 'chestnut', 'elm', 'pear', 'pine'];
  const rows = [5, 9, 13, 17.4, 21.6, 88, 92, 96, 100, 104];
  const trees = rows.flatMap((y, r) => Array.from({ length: 14 }, (_, i) =>
    at(kinds[(i * 2 + r * 3) % kinds.length]!, i * 7.8 - 1 + (r % 2) * 3.9, y + ((i * 5 + r) % 4) * 0.3)));
  const sides = [31, 36, 41, 54.6, 60, 77, 82].flatMap((y, i) => [at(kinds[(i + 2) % 7]!, 0.6 + (i % 2) * 1.4, y), at(kinds[i % 7]!, 99.4 - (i % 2) * 1.4, y + 1)]);
  // The farmhouse, the cottage and the ways out stay in view.
  const open = ([, x, y]: Piece) => (Math.abs(x - 50) > 6 || y < 12) && !(y > 11 && y < 30 && ((x > 1 && x < 49) || (x > 66 && x < 98)));
  return [...trees.filter(open), ...sides].sort((a, b) => a[2] - b[2]);
}

const bench = on(parkPixel, 36.4, 58, 32, 32);
// On their back in the grass, looking for shapes.
const clouds = (random: () => number): Step[] => [
  { ms: 7000 + random() * 4000, look: 'stand', face: 'south', move: 'flop', feeling: '☁️' },
  { ms: 3600, look: 'stand', face: 'south', move: 'flop', feeling: pick(random, ['🐑', '🐘', '🐢', '🦆']) },
  { ms: 1300, look: 'stand', face: 'south', move: 'stretch', feeling: '😌' },
];
// Round and round between the flowers. The butterfly wins.
const chase = (random: () => number): Step[] => [
  ...times(1 + Math.floor(random() * 2), () => [
    { ms: 1500, look: 'walk', face: 'east', to: { x: 71, y: 38.9 }, feeling: '🦋' },
    { ms: 340, look: 'stand', face: 'east', move: 'hop' },
    { ms: 1500, look: 'walk', face: 'west', to: { x: 60, y: 39.3 }, feeling: '🦋' },
    { ms: 340, look: 'stand', face: 'west', move: 'hop' },
  ] as Step[]),
  random() < 0.5
    ? { ms: 1500, look: 'stand', face: 'south', move: 'flop', feeling: '😵' }
    : { ms: 1700, look: 'stand', face: 'south', move: 'sway', feeling: '🦋' },
  { ms: 1200, look: 'stand', face: 'south', move: 'giggle', feeling: '😆' },
];
const water = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'munch', feeling: '💧' },
  { ms: 900, look: 'walk', face: 'west', to: { x: 14.6, y: 39.4 } },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'munch', feeling: '💧' },
  { ms: 1300, look: 'stand', face: 'south', move: 'hop', feeling: '🌻', spark: true },
  { ms: 900, look: 'walk', face: 'east', to: { x: 22.4, y: 39.4 } },
];
const harvest = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'east', move: 'dig' },
  { ms: 1800, look: 'stand', face: 'east', move: 'wobble', feeling: '😣' },
  { ms: 900, look: 'stand', face: 'south', move: 'flop', feeling: '😵', puff: true },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🎃', '🥕', '🥔']), spark: true },
];
// Shakes the tree and gets more than expected.
const apples = (random: () => number): Step[] => [
  { ms: 1500 + random() * 800, look: 'stand', face: 'north', move: 'shiver' },
  { ms: 900, look: 'stand', face: 'north', move: 'hops' },
  { ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: '🍎' },
  { ms: 1300, look: 'stand', face: 'south', move: 'wobble', feeling: '😵' },
  { ms: 3600 + random() * 2000, look: 'sit', face: 'west', move: 'munch', feeling: '🍎' },
];
const skim = (random: () => number): Step[] => [
  { ms: 1500 + random() * 900, look: 'stand', face: 'south', feeling: '🪨' },
  { ms: 620, look: 'stand', face: 'south', move: 'sneeze' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '💦' },
  { ms: 1500 + random() * 900, look: 'stand', face: 'south', feeling: '🪨' },
  { ms: 620, look: 'stand', face: 'south', move: 'sneeze' },
  random() < 0.5 ? { ms: 1400, look: 'stand', face: 'west', move: 'shrink', feeling: '😑' } : { ms: 1400, look: 'stand', face: 'west', move: 'hops', feeling: '🎉' },
];
// Does what the frog does.
const leapfrog = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'sit', face: 'west', feeling: '🐸' },
  { ms: 1400, look: 'sit', face: 'west', move: 'hops' },
  { ms: 1100, look: 'sit', face: 'west', feeling: 'what' },
  { ms: 1700, look: 'sit', face: 'west', move: 'hops', feeling: '🐸' },
  { ms: 1200, look: 'stand', face: 'south', move: 'giggle', feeling: '😆' },
];
const sniff = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north', move: 'munch', feeling: '🌼' },
  { ms: 1000, look: 'stand', face: 'south', move: 'shiver', feeling: '😣' },
  { ms: 620, look: 'stand', face: 'south', move: 'sneeze', feeling: '🤧', puff: true },
  { ms: 1300, look: 'stand', face: 'south', move: 'shrink', feeling: '😳' },
];

const spots: Spot[] = [
  { id: 'river blanket', shared: true, quiet: true, seats: [{ x: 30.2, y: 64.4, steps: picnic('east', 'salad') }, { x: 37.8, y: 64.6, steps: picnic('west', 'pasta') }] },
  { id: 'cherry blanket', shared: true, quiet: true, seats: [{ x: 60.4, y: 63.6, steps: picnic('east', 'meal') }, { x: 68.8, y: 63.8, steps: picnic('west', 'salad') }] },
  { id: 'cloud watching', shared: true, quiet: true, seats: [{ x: 60, y: 57, steps: clouds }, { x: 66, y: 56, steps: clouds }] },
  { id: 'shady bench', shared: true, quiet: true, seats: [{ ...bench(9, 28), steps: lounge(6) }, { ...bench(23, 28), steps: lounge(6) }] },
  { id: 'flower field', shared: true, seats: [{ x: 60, y: 39.3, steps: chase }, { x: 65.6, y: 47.8, steps: sniff }] },
  { id: 'vegetable patch', shared: true, seats: [{ x: 22.4, y: 39.4, steps: water }, { x: 22.4, y: 42.6, steps: harvest }] },
  { id: 'apple tree', seats: [{ x: 60, y: 81.2, steps: apples }] },
  { id: 'skimming stones', seats: [{ x: 57.6, y: 67.6, steps: skim }] },
  { id: 'frog', seats: [{ x: 44, y: 75.4, steps: leapfrog }] },
];

export const meadow: Outdoor = { pieces, life, border, ground, spots };
