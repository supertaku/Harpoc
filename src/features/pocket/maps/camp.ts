import { bend, dock, oval, trail } from '../strips';
import { lounge, nap, pick, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';
import { glow, live, woods } from './woods';

// Pine camp: everybody meets at the campfire. Tents stand around it, and a river has to be crossed on the way from the north.

const stones: [number, number][] = [[69, 45.6], [70.6, 43.8], [68.6, 42], [70.4, 40.2], [69, 38.4], [70.4, 36.6]];
const ground = [
  bend('water', 8.5, [-4, 37], [14, 37], [30, 42], [44, 40], [58, 39], [72, 41.6], [86, 39], [104, 42]),
  trail(4.6, [50, 18], [48, 25], [52, 31], [50, 36]),
  trail(4.6, [50, 44], [50, 50], [50, 56]),
  trail(4.2, [-2, 50], [12, 51.6], [26, 55], [38, 57]),
  trail(4.2, [102, 50], [88, 52], [74, 56], [62, 57]),
  trail(4.6, [50, 62], [46, 70], [53, 78], [50, 92]),
  trail(3.6, [30, 56], [24, 62], [26, 70], [36, 74], [47, 72]),
  trail(3.6, [70, 57], [78, 63], [75, 72], [62, 76], [52, 76]),
  trail(3.4, [50, 30], [62, 31.4], [70, 35]),
  trail(3.4, [69, 46], [66, 50], [60, 54]),
  oval('clay', 50, 58.6, 17.5, 8.4),
  dock(6.4, [50, 35], [50, 45]),
  dock(5, [32, 36], [32, 41]),
  ...stones.map(([x, y]) => oval('stone', x, y, 2, 0.7)),
];

const pieces: Piece[] = [
  // Across the river
  at('building.town.cabin', 26, 30.6), at('building.town.camper', 82, 30.6), at('board', 63, 28.6), at('signpost', 45.4, 28), at('campboard', 57, 33.4),
  at('barrel', 36.4, 35), at('catch', 27.4, 35.6), at('pine', 8, 31), at('spruce', 13, 33), at('pine', 95, 35), at('elm', 41, 27),
  // Campfire circle
  at('longlog', 50, 54.8), at('log', 39.4, 59.6), at('log', 60.6, 59.6), ...row('stumplet', 64, [45.4, 54.6]),
  at('marshmallow', 54, 60.2), at('marshmallows', 46, 60.2), glow(50, 59), ...row('granite', 60.5, [48.2, 51.8]), ...row('shorestone', 58.9, [48.4, 51.6]),
  // Tents
  at('canvas', 17, 60), at('tent', 15, 71), at('tentbeige', 84, 63), at('canvas', 86, 73), at('backpack', 23, 61), at('backpack', 78.6, 73.6),
  at('bagblue', 28.4, 67), at('bagpink', 32.6, 67), at('lanternpost', 36.4, 66.6),
  // Wood and supper
  at('chopping', 27, 51.6), at('woodpile', 21.6, 51), at('woodpile', 17, 51.4), at('table', 71, 66), at('grill', 66.6, 66),
  // Trees and clearings
  at('pine', 36, 50), at('spruce', 8, 46), at('elm', 14, 47), at('pine', 80, 47), at('spruce', 85, 48), at('pine', 91, 46.4), at('chestnut', 93, 57),
  at('pine', 40, 80), at('spruce', 35, 82), at('pine', 27, 80), at('chestnut', 22, 82), at('pine', 62, 82), at('spruce', 67, 80), at('pine', 74, 81), at('elm', 81, 82),
  ...row('mushbrown', 52, [38.6, 8]), at('morels', 60, 50), at('mushtall', 31, 76), at('morels', 64, 78), at('stump', 58, 71), at('granite', 41, 47), at('granite', 58, 46.6), at('shorestone', 24, 45.6),
  at('reed', 21, 43.6), at('reed', 41, 44.6), at('reed', 79, 44.6), at('reed', 60, 36.6), at('rock', 12, 38.6), at('lanternpost', 45.6, 46), at('lanternpost', 54.6, 35),
];

const life: Piece[] = [
  live('fire', 50, 60), live('guitar', 57.6, 55.6), live('stew', 72, 70.8), live('trunk', 20, 39.6), live('crow', 63, 47.6), live('butterflyblue', 40, 69), live('frog', 43, 46.4),
];

// Around the fire, everyone holds a marshmallow. Some toast it for too long.
const toast = (face: Step['face'], look: Step['look'] = 'seat', tuck?: number) => (random: () => number): Step[] => {
  const by = (ms: number, more: Partial<Step> = {}): Step => ({ ms, look, face, tuck, ...more });
  return [
    by(3000 + random() * 2500), by(2600, { feeling: '🍡' }),
    ...(random() < 0.45
      ? [by(900, { move: 'startle', feeling: '🔥' }), by(1300, { move: 'shiver', feeling: '😱' }), by(1300, { move: 'giggle', feeling: '😅' })]
      : [by(3000, { move: 'munch', feeling: '😋' })]),
    by(3400 + random() * 2500, { move: 'sway', feeling: 'music' }), by(1300, { feeling: pick(random, ['love', '🥰', '✨']) }),
  ];
};
const chop = (random: () => number): Step[] => [
  ...times(3, (): Step[] => [{ ms: 1500, look: 'stand', face: 'east', move: 'dig', feeling: '🪓' }, { ms: 420, look: 'stand', face: 'east', move: 'hop', puff: true, spark: true, feeling: '🪵' }]),
  { ms: 1400, look: 'stand', face: 'south', move: 'stretch', feeling: random() < 0.5 ? '😮‍💨' : '💪' },
];
const stir = (random: () => number): Step[] => [
  { ms: 3200 + random() * 1500, look: 'stand', face: 'west', move: 'sway' }, { ms: 1300, look: 'stand', face: 'west', move: 'munch', feeling: '🥄' },
  { ms: 1200, look: 'stand', face: 'west', feeling: pick(random, ['🧂', '🥕', '🧅']) }, { ms: 3000, look: 'stand', face: 'west', move: 'sway', feeling: 'music' },
  { ms: 1200, look: 'stand', face: 'south', move: 'hops', feeling: '😋' },
];
// A tug on the line. Not every catch is a fish.
const fish = (random: () => number): Step[] => {
  const wait = (ms: number, more: Partial<Step> = {}): Step => ({ ms, look: 'stand', face: 'south', ...more });
  return [
    wait(2200, { feeling: '🎣' }), wait(4500 + random() * 3000), wait(2600, { move: 'nod', feeling: 'sleepy' }), wait(460, { move: 'startle', feeling: 'oh' }),
    wait(1500, { move: 'shiver', feeling: '🎣' }), wait(1700, { move: 'hops', feeling: pick(random, ['🐟', '🥾', '🐠', '🦀']), spark: true }), wait(1200, { move: 'giggle', feeling: '😆' }),
  ];
};
// From stone to stone, with a wobble in the middle.
const crossing = (random: () => number): Step[] => [
  ...stones.flatMap(([x, y], i): Step[] => [
    { ms: 420, look: 'stand', face: 'north', to: { x, y: y + 0.3 }, move: 'hop' },
    ...(i === 2 ? [{ ms: 1500, look: 'stand', face: 'north', move: 'wobble', feeling: '😰' } as Step] : [{ ms: 340, look: 'stand', face: 'north' } as Step]),
  ]),
  { ms: 500, look: 'walk', face: 'north', to: { x: 70.4, y: 34.6 } },
  { ms: 1300, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🥳', '💪', '😎']), spark: true },
];
// The backpack weighs more than its owner.
const pack = (random: () => number): Step[] => [
  { ms: 1300, look: 'stand', face: 'west', feeling: '🎒' }, { ms: 1500, look: 'stand', face: 'west', move: 'dig' }, { ms: 900, look: 'stand', face: 'south', move: 'wobble', feeling: '😬' },
  { ms: 1900, look: 'stand', face: 'south', move: 'flop', feeling: '🎒', puff: true }, { ms: 1300, look: 'sit', face: 'east', feeling: pick(random, ['😵', '😅', '🙃']) },
];

const spots: Spot[] = [
  { id: 'campfire', shared: true, quiet: true, seats: [
    { x: 39.4, y: 59.2, steps: toast('east') }, { x: 60.6, y: 59.2, steps: toast('west') },
    { x: 48.5, y: 54.6, steps: toast('south', 'stand', 6) }, { x: 51.5, y: 54.6, steps: toast('south', 'stand', 6) },
    { x: 45.4, y: 63.7, steps: toast('north', 'stand', 6) }, { x: 54.6, y: 63.7, steps: toast('north', 'stand', 6) },
  ] },
  { id: 'fishing', shared: true, quiet: true, seats: [{ x: 30.8, y: 41.8, steps: fish }, { x: 33.3, y: 41.8, steps: fish }] },
  { id: 'sleeping bags', shared: true, quiet: true, seats: [{ x: 28.4, y: 66.7, steps: nap }, { x: 32.6, y: 66.7, steps: nap }] },
  { id: 'stump', quiet: true, seats: [{ x: 58, y: 70.6, steps: lounge(4) }] },
  { id: 'stepping stones', seats: [{ x: 68.6, y: 47.4, steps: crossing }] },
  { id: 'firewood', seats: [{ x: 24.8, y: 52, steps: chop }] },
  { id: 'stew', seats: [{ x: 76, y: 71, steps: stir }] },
  { id: 'backpack', seats: [{ x: 25.4, y: 61.4, steps: pack }] },
];

const border = () => woods(['pine', 'spruce', 'pine', 'elm', 'pine', 'spruce', 'pine', 'spruce', 'elm', 'pine', 'chestnut'], undefined, [4, 6.6, 9.2, 11.8, 14.4, 17, 19.6, 86, 88.6, 91.2, 93.8, 96.4, 99, 101.6]);

export const camp: Outdoor = { pieces, life, border, ground, spots };
