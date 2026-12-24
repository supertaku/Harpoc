import { cook, dine, pick, type Spot, type Step } from '../steps';
import { furniture, plant, bush, lamp, door, window, picture, type IndoorScene } from './indoorKit';
import type { Piece } from './kit';
import { partition, partitionEnd, put } from './partitions';

const serve = (treat: string) => (random: () => number): Step[] => [
  { ms: 3000 + random() * 2000, look: 'stand', face: 'south', tuck: 7, move: 'munch' },
  { ms: 1100, look: 'stand', face: 'west', tuck: 7, feeling: '🤔' },
  { ms: 2600, look: 'stand', face: 'north', tuck: 7, move: 'shiver' },
  { ms: 1400, look: 'stand', face: 'south', tuck: 7, move: 'hop', feeling: treat, spark: true },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'south', tuck: 7 },
];
const order = (treats: string[]) => (random: () => number): Step[] => [
  { ms: 2600 + random() * 1800, look: 'stand', face: 'north', feeling: '🤔' },
  { ms: 1300, look: 'stand', face: 'north', move: 'hops' },
  { ms: 2400 + random() * 1200, look: 'stand', face: 'north' },
  { ms: 1700, look: 'stand', face: 'south', move: 'hop', feeling: pick(random, treats), spark: true },
];
// Carries a plate to the table by the wall, and comes back for the next one.
const wait = (random: () => number): Step[] => {
  const plate = pick(random, ['🍰', '🍝', '🥞']);
  const slip = random() < 0.4;
  return [
    { ms: 1200, look: 'stand', face: 'north', feeling: '🛎️' },
    { ms: 1500, look: 'walk', face: 'south', to: { x: 35, y: 47 }, feeling: plate },
    ...(slip ? [{ ms: 900, look: 'stand', face: 'west', move: 'wobble', feeling: '😱' } as Step] : []),
    { ms: 2300, look: 'walk', face: 'west', to: { x: 24.5, y: 50.6 }, feeling: plate },
    { ms: 1300, look: 'stand', face: 'west', move: 'hop', feeling: slip ? '😅' : '😊' },
    { ms: 2100, look: 'walk', face: 'east', to: { x: 35, y: 47 } },
    { ms: 1300, look: 'walk', face: 'north', to: { x: 36.6, y: 42.2 } },
    { ms: 700, look: 'stand', face: 'south', move: 'stretch' },
  ];
};
// Two friends in a booth: one on the sofa, one on the stool across the table.
const booth = (face: 'south' | 'north', treat: string) => (random: () => number): Step[] => {
  const pose = { look: 'stand', face, tuck: face === 'south' ? 7 : 5 } as const;
  return [
    { ms: 3600 + random() * 2500, ...pose, move: 'munch' },
    { ms: 1300, ...pose, move: 'giggle', feeling: pick(random, ['😂', 'love', treat]) },
    { ms: 3000 + random() * 2500, ...pose, move: 'munch' },
    { ms: 1300, ...pose, feeling: pick(random, ['oh', '😋', '😏']) },
    { ms: 2600 + random() * 1500, ...pose, move: 'sway' },
  ];
};
const stroke = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'sit', face: 'east', move: 'dig' },
  { ms: 1500, look: 'sit', face: 'east', move: 'giggle', feeling: 'love' },
  { ms: 2600 + random() * 2000, look: 'sit', face: 'east', move: 'dig' },
  { ms: 1200, look: 'sit', face: 'east', feeling: pick(random, ['🐾', '😻', '🤧']) },
];

const spots: Spot[] = [
  { id: 'coffee bar', seats: [{ x: 22.9, y: 38.5, steps: serve('☕') }] },
  { id: 'stove', seats: [{ x: 36.2, y: 28.6, steps: cook }] },
  { id: 'waiter', seats: [{ x: 36.6, y: 42.2, steps: wait }] },
  { id: 'queue', shared: true, seats: [{ x: 22.9, y: 42.6, steps: order(['☕', '🍩']) }, { x: 24.4, y: 46, steps: order(['😋', '🧁']) }] },
  { id: 'ice cream', seats: [{ x: 11, y: 42.6, steps: order(['🍦', '🍨', '🍧']) }] },
  { id: 'window booth', shared: true, quiet: true, seats: [{ x: 66, y: 27.9, steps: booth('south', '☕') }, { x: 66, y: 34.9, steps: booth('north', '☕') }] },
  { id: 'sunny booth', shared: true, quiet: true, seats: [{ x: 93, y: 27.9, steps: booth('south', '🍰') }, { x: 93, y: 34.9, steps: booth('north', '🍰') }] },
  { id: 'wall table', shared: true, seats: [{ x: 9.5, y: 50.1, steps: dine('east', 'pasta') }, { x: 19.7, y: 50.1, steps: dine('west', 'donuts') }] },
  { id: 'terrace', shared: true, seats: [{ x: 74.9, y: 77.1, steps: dine('east', 'salad') }, { x: 85.1, y: 77.1, steps: dine('west', 'meal') }] },
  { id: 'cat', quiet: true, seats: [{ x: 29, y: 80.4, steps: stroke }] },
];

const tableFor2 = (x: number, y: number): Piece[] => [
  furniture('dining.table', x, y, 6.8), furniture('chair.east', x - 5.1, y, 3.4), furniture('chair.west', x + 5.1, y, 3.4),
];
const booths = [66, 79.5, 93];

// The counter and open kitchen, booths by the windows, and a garden terrace at the front.
export const cafe: IndoorScene = {
  spots, floor: 'cafe', wall: 'cafe', ground: '#E9DCCB',
  rooms: [
    { x: 0, y: 23.5, width: 41, height: 16.2, floor: 'kitchen' }, { x: 59.4, y: 23.5, width: 40.6, height: 13.6, floor: 'home' },
    { x: 37, y: 43.7, width: 26, height: 12.6, floor: 'checks' },
    { x: 0, y: 66, width: 100, height: 19.8, floor: 'garden' }, { x: 5, y: 66, width: 90, height: 16.6, floor: 'brick' }, { x: 43, y: 82.6, width: 14, height: 5, floor: 'brick' },
  ],
  walls: [
    { x: 0, width: 41, base: 23.5, wall: 'kitchen' }, partitionEnd(41, 37.6, 'cafe'),
    { x: 0, width: 36, base: 66, wall: 'brick' }, { x: 64, width: 36, base: 66, wall: 'brick' },
  ],
  edge: [door, ...booths.map((x) => window(x, 'curtain.red')), picture(56.4, 'flower'), bush(5, 84), bush(95, 84), plant(45, 26), plant(55, 26)],
  rugs: [],
  pieces: [
    ...partition(41, 20.4, 34.6),
    // Kitchen
    furniture('ice.menu', 16.2, 23.6, 6.8), furniture('ice.menu', 26, 23.6, 6.8),
    furniture('fridge', 3, 28, 3.4), ...[16.2, 23, 29.8].map((x) => furniture('kitchen.cabinet', x, 27.6, 6.8)), furniture('stove', 36.2, 26.8, 3.4),
    furniture('kitchen.sink', 16.2, 25.9, 6.8), furniture('coffee.machine', 29.8, 25.9, 3.4),
    furniture('dining.table', 10, 34.8, 6.8),
    // Counter
    furniture('ice.counter.left', 4.2, 39.6, 3.4), furniture('ice.display', 7.6, 39.6, 3.4), furniture('ice.display.blue', 11, 39.6, 3.4),
    furniture('ice.display.cream', 14.4, 39.6, 3.4), furniture('ice.counter.right', 17.8, 39.6, 3.4), furniture('donuts.case', 22.9, 39.6, 6.8), furniture('desk.register', 29.7, 39.6, 6.8),
    // Booths
    ...booths.flatMap((x) => [furniture('sofa.red', x, 28.6, 6.8), furniture('dining.table', x, 32.4, 6.8), furniture('stool', x, 34.6, 3.4)]),
    ...[72.7, 86.3].map((x) => furniture('plant.tall', x, 29.4, 3.4)),
    // Dining room
    ...tableFor2(14.6, 50.4), ...tableFor2(14.6, 60), furniture('sideboard', 28, 61.6, 6.8), furniture('fruit', 28, 59.8, 3.4), lamp(4, 45.4), lamp(33.4, 62.2),
    ...tableFor2(85, 45.6), furniture('sofa.red', 80, 57, 6.8), furniture('sofa.red', 87, 57, 6.8), furniture('dessert.display', 83.4, 61.6, 6.8),
    furniture('plant.big', 95.6, 57, 6.8), lamp(74.4, 57), furniture('case', 95.4, 41, 6.8),
    // Terrace
    ...[8, 17, 26].map((x) => furniture('window.plain', x, 65.7, 6.8)), ...[74, 83, 92].map((x) => furniture('window.plain', x, 65.7, 6.8)),
    put('lanternpost', 38, 69.6), put('lanternpost', 62, 69.6),
    put('umbrella', 20, 74), ...tableFor2(20, 75.8), put('umbrella', 80, 75.6), ...tableFor2(80, 77.4),
    put('flowercart', 34, 70.4), put('rosepot', 66.4, 70), put('lemonade', 92, 72),
    ...[14, 21, 28, 35, 65, 72, 79, 86].map((x) => put('hedge', x, 85.2)), put('roses', 41, 85), put('roses', 59, 85), put('topiary', 2.6, 74), put('topiary', 97.4, 78),
  ],
  food: [
    furniture('fruit', 8.8, 33.4, 3.4), furniture('salad', 11.6, 33.4, 3.4),
    furniture('coffee', 64.6, 30.6, 3.4), furniture('donuts', 67.4, 30.6, 3.4), furniture('coffee', 78.2, 30.6, 3.4), furniture('salad', 94.4, 30.6, 3.4), furniture('donuts', 91.6, 30.6, 3.4),
    furniture('pasta', 12.8, 49.1, 3.4), furniture('donuts', 16.4, 49.1, 3.4), furniture('salad', 14.6, 58.7, 3.4), furniture('coffee', 85, 44.3, 3.4),
    furniture('donuts', 20, 74.5, 3.4), furniture('salad', 78.2, 76.1, 3.4), furniture('meal', 81.8, 76.1, 3.4),
  ],
  moving: [['oven', 9, 28.2, 6.8], ['kneader', 23, 26.3, 6.8], ['omelette', 37.5, 24.9, 6.8], ['cuckoo', 59, 23.6, 3.4], ['coffee', 83.4, 60.4, 3.4], ['cat', 35.4, 80.8, 10.2]],
};
