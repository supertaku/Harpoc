import { oval, trail } from '../strips';
import { dine, lounge, on, parkPixel, pick, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';
import { glow, live, woods } from './woods';

// Mushroom wood: a fairy ring in the middle, a tea party beside it and a pond, all below the big mushroom house.

const ground = [
  oval('water', 77.6, 77, 10, 3.4),
  trail(4.2, [50, 18], [44, 25], [46, 33], [50, 45]),
  trail(4.2, [-2, 50], [12, 53], [24, 50], [38, 50]),
  trail(4.2, [102, 50], [88, 48], [76, 52], [62, 50]),
  trail(4.2, [50, 55], [45, 66], [53, 75], [50, 92]),
  trail(3.4, [46, 34], [56, 35], [64, 34]),
  trail(3.4, [46, 67.8], [38, 69], [30, 72]),
  trail(3.4, [52, 71], [62, 69], [70, 66]),
  trail(3.4, [44, 27], [38, 32], [30, 34.6], [23, 35]),
  oval('path', 50, 50, 16, 6.4),
  oval('grass', 50, 50, 12, 4.6),
];

// The fairy ring has a gap for every path.
const ring = Array.from({ length: 24 }, (_, i) => i).filter((i) => i % 6).map((i): Piece =>
  at(i % 3 ? 'mushbrown' : 'morels', 50 + 18.4 * Math.cos((i / 12) * Math.PI), 50.6 + 7.6 * Math.sin((i / 12) * Math.PI)));
// Toadstools light the way at night.
const lights = [[46, 24.6], [47.8, 29], [53.6, 38.4], [8, 50.6], [17, 55], [27.6, 52.8], [93, 46.8], [82, 46.6], [72, 55], [43, 62.6], [55.6, 77], [47.4, 82], [39, 66.6], [61, 71.6]] as const;

const pieces: Piece[] = [
  at('building.town.mushroom', 66, 32.6), at('building.town.treehouse', 20, 33.4), at('flowercart', 55.4, 31.6), at('rosepot', 76, 32.6), at('gardenbird', 57.6, 28), at('signpost', 40, 25),
  ...ring, ...lights.flatMap(([x, y], i) => [at(i % 2 ? 'mushtall' : 'morels', x, y), glow(x, y)]),
  // Tea party
  at('furniture.indoor.table.check', 73, 64), at('cakestand', 73, 64.1), ...row('stumplet', 63.6, [69, 77]), ...row('rosepot', 58, [66, 80]), at('stumplet', 73, 60.6), at('mat', 84, 64),
  // Swing, log and berries
  at('tireswing', 27, 66), at('mosslog', 18, 73), at('bluebells', 12, 70), at('sedum', 20, 77), at('watering', 34, 74), at('basket', 30, 79),
  // Pond
  at('pads', 73, 76), at('pads', 80, 78.4), at('lilies', 77, 75), at('reed', 67.4, 78.6), at('reed', 88, 78), at('granite', 70, 80), at('rock', 85, 75),
  // Green corner
  at('grassarch', 86, 42.4), at('bluebells', 80, 41), at('orchid', 92, 43), at('violets', 80, 37),
  // Trees and clearings
  at('elm', 9, 44), at('oakwide', 33, 42), at('elm', 71, 44), at('chestnut', 91, 59), at('elm', 10, 62), at('chestnut', 20, 84), at('oakwide', 62, 82), at('elm', 92, 70),
  at('sedum', 26, 44), at('violets', 14, 57), at('bluebells', 61, 62), at('violets', 37, 60), at('petals', 40, 74), at('clover', 57, 63), at('stump', 22, 41),
];

const life: Piece[] = [
  live('frog', 68.6, 73.6), live('frog', 86, 80), live('butterflyblue', 24, 46), live('butterflyred', 63, 60), live('butterflyblue', 78, 40), live('cat', 60, 34.4),
];

// Round and round between the mushrooms and the middle.
const place = (turn: number) => ({ x: 50 + 9.6 * Math.cos((turn / 4) * Math.PI), y: 50.8 + 3.3 * Math.sin((turn / 4) * Math.PI) });
const dance = (start: number) => (random: () => number): Step[] => [
  { ms: 700, look: 'stand', face: 'south', move: 'hop', feeling: 'music' },
  ...times(8, (i): Step[] => {
    const turn = start + i + 1, side = turn % 8;
    return [
      { ms: 1050, look: 'walk', to: place(turn), face: side && side < 5 ? 'west' : 'east', feeling: i % 3 ? undefined : 'music' },
      ...(i % 4 === 3 ? [{ ms: 880, look: 'stand', spin: true, move: 'hops', feeling: pick(random, ['✨', '🍄', '🧚']), spark: true } as Step] : []),
    ];
  }),
  { ms: 1300, look: 'stand', face: 'south', move: 'wobble', feeling: '😵' },
];
// Higher and higher, and a push from behind.
const tire = on(parkPixel, 27, 66, 96, 80);
const swing = (random: () => number): Step[] => [
  { ms: 1200, look: 'seat', face: 'east' },
  ...times(5 + Math.floor(random() * 3), (i): Step[] => {
    const far = Math.min(7, 2 + i * 1.4);
    return [
      { ms: 620, look: 'seat', face: 'east', to: tire(63.5 + far, 78 - far * 0.5), feeling: i === 4 ? '🤩' : undefined },
      { ms: 620, look: 'seat', face: 'east', to: tire(63.5 - far, 78 - far * 0.5) },
    ];
  }),
  { ms: 500, look: 'seat', face: 'east', to: tire(63.5, 78) }, { ms: 1200, look: 'seat', face: 'east', feeling: pick(random, ['😆', 'love', '😵']) },
];
const push = (random: () => number): Step[] => [
  ...times(6, (): Step[] => [{ ms: 340, look: 'stand', face: 'east', move: 'right' }, { ms: 900, look: 'stand', face: 'east' }]),
  { ms: 1200, look: 'stand', face: 'east', move: 'giggle', feeling: pick(random, ['😆', '😮‍💨', '💪']) },
];
const pickMushrooms = (random: () => number): Step[] => [
  { ms: 2600, look: 'sit', face: 'west', move: 'dig' }, { ms: 1300, look: 'sit', face: 'west', feeling: '🍄' }, { ms: 2400, look: 'sit', face: 'west', move: 'dig' },
  { ms: 1000, look: 'stand', face: 'south', move: 'hops', feeling: '🧺' }, { ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: pick(random, ['🐛', '🐌', '🐞']) }, { ms: 1300, look: 'stand', face: 'south', move: 'giggle', feeling: '😅' },
];
const leap = (random: () => number): Step[] => [
  { ms: 1600, look: 'sit', face: 'east', feeling: '🐸' },
  ...times(3, (i): Step[] => [{ ms: 340, look: 'sit', face: 'east', move: 'hop' }, { ms: 900, look: 'sit', face: 'east', feeling: i === 1 ? '🐸' : undefined }]),
  { ms: 1400, look: 'stand', face: 'south', move: 'giggle', feeling: pick(random, ['😆', '👑', '💋']) },
];
// Now you see me, now you don't.
const peekaboo = (random: () => number): Step[] => [
  { ms: 1500, look: 'stand', face: 'north', feeling: '🤫' }, { ms: 1700, look: 'stand', face: 'north', move: 'shrink' },
  { ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: '👻', spark: true }, { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '😆' },
  { ms: 1600, look: 'stand', face: 'north', move: 'shrink', feeling: '🙈' }, { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🐵', '😜', '🥳']), spark: true },
];

const spots: Spot[] = [
  { id: 'fairy ring', shared: true, seats: [0, 2, 4, 6].map((turn) => ({ ...place(turn), steps: dance(turn) })) },
  { id: 'tea party', shared: true, quiet: true, seats: [
    { x: 69, y: 63.2, steps: dine('east', 'coffee') }, { x: 77, y: 63.2, steps: dine('west', 'coffee') }, { x: 73, y: 60.4, steps: lounge(8) },
  ] },
  { id: 'tire swing', shared: true, seats: [{ ...tire(63.5, 78), steps: swing }, { ...tire(46, 82), steps: push }] },
  { id: 'log', shared: true, quiet: true, seats: [{ x: 16.8, y: 72.7, steps: lounge(5) }, { x: 19.4, y: 72.7, steps: lounge(5) }] },
  { id: 'mushrooms', seats: [{ x: 33, y: 79, steps: pickMushrooms }] },
  { id: 'frogs', seats: [{ x: 65, y: 74.6, steps: leap }] },
  { id: 'peekaboo', seats: [{ x: 86, y: 42.2, steps: peekaboo }] },
];

const border = () => woods(['oakwide', 'elm', 'chestnut', 'oakwide', 'pear', 'elm', 'oakwide'], (x, y) => y > 18 && y < 30 && x > 55 && x < 77);

export const mushrooms: Outdoor = { pieces, life, border, ground, spots };
