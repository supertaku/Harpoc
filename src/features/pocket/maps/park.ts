import { dock, oval, trail, type Strip } from '../strips';
import { parkPixel, on, pick, picnic, lounge, play, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';

// Picnic park is laid out by hand. Every picture keeps its own size, so people, trees and toys match.

const pieces: Piece[] = [
  // The treehouse and the snack corner
  at('building.town.treehouse', 30, 25), at('building.town.cabin', 77, 25),
  at('ice', 74, 34.6), at('lemonade', 86, 33), at('table', 64, 32.6), at('table', 91.5, 37.5), at('menu', 82, 34.4),
  at('flowercart', 57, 29), ...row('rosepot', 27.4, [45, 55]), at('lanternpost', 56.5, 35), at('hedgegreen', 60.5, 27.5),
  // Flower garden
  ...row('sunflower', 33, [8, 10.6, 13.2]), ...row('redflowers', 37, [7, 9.4, 11.8]), ...row('petunia', 40, [7.6, 12.4]),
  ...row('bluebells', 43.5, [8, 12.6]), at('gardenbird', 15.4, 35.6), at('watering', 14.6, 41.4), at('blossom', 21, 31),
  // Pond
  at('prop.bench.wood', 36, 39.7), at('lanternpost', 31.6, 39.6), at('rosepot', 40.6, 39.8),
  at('pads', 35, 44), at('pads', 41, 46), at('lilies', 32.4, 45.4), at('lilies', 42.6, 49.4), at('pads', 29.4, 55),
  at('reed', 27.4, 44.4), at('reed', 44.4, 53), at('reed', 25.6, 57), at('skiff', 34.4, 51), at('rock', 45.6, 45.6),
  // Playground
  at('archslide', 61, 49.5), at('sandbox', 70.3, 59.9), at('lanternpost', 55.4, 47), at('bucket', 74.4, 58.4),
  at('playhouse', 69, 73.6), at('tubes', 82, 73), at('bars', 86, 79.4), at('ballbeach', 75.4, 76.6), at('hedgegreen', 63.4, 79.4),
  // Camp
  at('tent', 88, 61), at('log', 82, 63), at('cooking', 85.6, 66), at('stump', 92, 67),
  // Picnic lawn
  at('oakwide', 30.5, 69.5), at('picnic', 30.5, 72), at('picnic', 41.5, 67.8), at('grill', 47, 68), at('bush', 24, 77),
  at('blossom', 36.6, 76.6), at('blossom', 43.4, 78), at('pear', 21, 69), at('roses', 39.6, 73), at('ball', 45.6, 73.4),
  at('elm', 34, 82), at('lanternpost', 26.4, 66.6),
  at('prop.bench.wood', 12, 60), at('topiary', 8, 60), at('topiary', 16, 60), at('bush', 9, 68), at('wagon', 56, 82),
];

const life: Piece[] = [
  ['swing', 61, 57, 48 * parkPixel.x],
  ['pony', 66.5, 62, 32 * parkPixel.x],
  ['trampoline', 72, 53.5, 48 * parkPixel.x],
  ['mill', 13, 80, 64 * parkPixel.x],
  ['flamingo', 28.6, 49, 32 * parkPixel.x],
  ['butterflyblue', 10.6, 34.4, 16 * parkPixel.x],
  ['butterflyred', 39.8, 70.4, 16 * parkPixel.x],
  ['butterflyblue', 56, 27.4, 16 * parkPixel.x],
  ['pigeon', 56, 72, 16 * parkPixel.x],
];

/** Rows of trees around the park, with a gap at each of the four ways out. */
function border(): Piece[] {
  const kinds = ['oakwide', 'elm', 'pear', 'elm', 'oakwide', 'pine', 'pear'];
  const rows = [6, 10, 14.5, 19, 23.4, 86.4, 90, 94, 98, 102];
  const trees = rows.flatMap((y, r) => Array.from({ length: 14 }, (_, i) => {
    const x = i * 7.8 - 1 + (r % 2) * 3.9;
    return at(kinds[(i * 3 + r * 2) % kinds.length]!, x, y + ((i * 7 + r) % 4) * 0.3);
  }));
  const sides = Array.from({ length: 11 }, (_, i) => 29 + i * 5.2).filter((y) => Math.abs(y - 50) > 3.4)
    .flatMap((y, i) => [at(kinds[i % 7]!, 1 + (i % 2) * 2, y), at(kinds[(i + 3) % 7]!, 99 - (i % 2) * 2, y + 1)]);
  // Nothing stands in front of the treehouse, the cabin or the ways out.
  const open = ([, x, y]: Piece) => (Math.abs(x - 50) > 6 || y < 16 || y > 95) && !(y > 18 && y < 30 && ((x > 15 && x < 45) || (x > 60 && x < 94)));
  return [...trees.filter(open), ...sides].sort((a, b) => a[2] - b[2]);
}

const slide = on(parkPixel, 61, 49.5, 48, 64);
const ladder = slide(38, 57);
const slideDown = (random: () => number): Step[] => times(1 + Math.floor(random() * 2.4), (i) => [
  ...(i ? [
    { ms: 700, look: 'walk', face: 'south', to: slide(16, 74) } as Step,
    { ms: 1000, look: 'walk', face: 'east', to: slide(38, 72) } as Step,
  ] : []),
  { ms: 380, look: 'walk', face: 'north', to: ladder },
  { ms: 1150, look: 'walk', face: 'north', to: slide(38, 36) },
  { ms: 420, look: 'walk', face: 'west', to: slide(29, 21) },
  { ms: 900, look: 'sit', face: 'west', move: 'wobble', feeling: i ? '🤩' : '😳' },
  { ms: 260, look: 'sit', face: 'west', to: slide(10, 27), rush: true },
  { ms: 480, look: 'sit', face: 'south', to: slide(8, 61), rush: true, feeling: '🤩' },
  { ms: 260, look: 'stand', face: 'south', to: slide(9, 70), move: 'hop', puff: true },
  { ms: 800, look: 'stand', face: 'south', move: 'hops', feeling: '✨', spark: true },
]);
const seesaw = (ride: 'left' | 'right') => (random: () => number): Step[] => {
  const face = ride === 'left' ? 'east' : 'west';
  return [
    { ms: 6000 + random() * 1500, look: 'seat', face, ride },
    { ms: 1500, look: 'seat', face, ride, feeling: pick(random, ['😆', '🤩', 'love']) },
    { ms: 6000 + random() * 1500, look: 'seat', face, ride },
  ];
};
const jump = (random: () => number): Step[] => [
  { ms: 3440, look: 'stand', face: 'south', move: 'bounce' },
  { ms: 1720, look: 'stand', spin: true, move: 'bounce', feeling: '🤩' },
  ...(random() < 0.4 ? [{ ms: 1500, look: 'stand', face: 'south', move: 'flop', feeling: '😵' } as Step] : []),
  { ms: 2580, look: 'stand', face: 'south', move: 'bounce' },
];
const gallop = (random: () => number): Step[] => [
  { ms: 4000 + random() * 2000, look: 'seat', face: 'west', move: 'gallop' },
  { ms: 1500, look: 'seat', face: 'west', move: 'gallop', feeling: '🤠' },
  { ms: 3000 + random() * 2000, look: 'seat', face: 'west', move: 'gallop' },
];
const teeter = on(parkPixel, 61, 57, 48, 32);
const pony = on(parkPixel, 66.5, 62, 32, 32);
const trampoline = on(parkPixel, 72, 53.5, 48, 80);
const bench = on(parkPixel, 36, 39.7, 32, 32);

const spots: Spot[] = [
  { id: 'slide', seats: [{ ...slide(38, 72), steps: slideDown }] },
  { id: 'seesaw', shared: true, seats: [{ ...teeter(9, 26), steps: seesaw('left') }, { ...teeter(39, 26), steps: seesaw('right') }] },
  { id: 'pony', seats: [{ ...pony(18, 26), steps: gallop }] },
  { id: 'trampoline', seats: [{ ...trampoline(24, 52), steps: jump }] },
  { id: 'sandbox', shared: true, seats: [{ x: 68, y: 59, steps: play('east', '🏰') }, { x: 72.6, y: 59.2, steps: play('west', '🐚') }] },
  { id: 'blanket', shared: true, quiet: true, seats: [{ x: 38.4, y: 67.2, steps: picnic('east', 'salad') }, { x: 44.6, y: 67.4, steps: picnic('west', 'meal') }] },
  { id: 'shade', shared: true, quiet: true, seats: [{ x: 27.4, y: 71.2, steps: picnic('east', 'pasta') }, { x: 33.6, y: 71.4, steps: picnic('west', 'salad') }] },
  { id: 'pond bench', shared: true, quiet: true, seats: [{ ...bench(9, 28), steps: lounge(6) }, { ...bench(23, 28), steps: lounge(6) }] },
];

// Picnic Park. The running trail wraps around a small lake, with a fishing pier.
const ground: Strip[] = [
  oval('water', 36, 48, 10.5, 7),
  oval('water', 32, 54, 8, 4.8),
  trail(
    5,
    [50, 20],
    [42, 29],
    [26, 34],
    [17, 45],
    [19, 56],
    [32, 64],
    [48, 59],
    [51, 50],
    [50, 41],
    [39, 36],
    [28, 36],
  ),
  trail(5, [0, 50], [17, 50]),
  trail(4, [100, 50], [80, 48], [73, 39], [62, 37], [50, 41]),
  trail(5, [47, 60], [59, 67], [62, 76], [50, 90]),
  trail(3.6, [59, 67], [64, 63], [65, 60]),
  oval('sand', 66, 53.4, 11.4, 9),
  dock(4, [44, 57], [38, 53], [38, 50]),
];

export const park: Outdoor = { pieces, life, border, ground, spots };
