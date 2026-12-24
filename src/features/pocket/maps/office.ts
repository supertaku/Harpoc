import { lounge, pick, times, type Spot, type Step } from '../steps';
import { bush, lamp, door, window, type IndoorScene } from './indoorKit';
import type { Piece } from './kit';
import { inside, partition, partitionEnd, put } from './partitions';

const type = (random: () => number): Step[] => [
  { ms: 4200 + random() * 2500, look: 'stand', face: 'north', tuck: 6, move: 'munch' },
  { ms: 1200, look: 'stand', face: 'north', tuck: 6, feeling: pick(random, ['💡', '😮', '😂']) },
  { ms: 3600 + random() * 2500, look: 'stand', face: 'north', tuck: 6, move: 'munch' },
  random() < 0.5
    ? { ms: 3200, look: 'stand', face: 'north', tuck: 6, move: 'nod', feeling: 'sleepy' }
    : { ms: 1200, look: 'stand', face: 'south', tuck: 6, move: 'stretch', feeling: '😌' },
];
// Round and round on the chair until the room spins too.
const whirl = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', tuck: 6, move: 'munch' },
  { ms: 900, look: 'stand', face: 'south', tuck: 6, feeling: '😏' },
  { ms: 3600 + random() * 1200, look: 'stand', spin: true, tuck: 6, feeling: '🤩' },
  { ms: 1700, look: 'stand', face: 'south', tuck: 6, move: 'wobble', feeling: '😵‍💫' },
  { ms: 1200, look: 'stand', face: 'south', tuck: 6, move: 'giggle', feeling: '😅' },
];
const present = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1200, look: 'stand', face: 'south', feeling: '📈' },
  { ms: 1600, look: 'stand', face: 'west', move: 'hops' },
  { ms: 3000 + random() * 1500, look: 'stand', face: 'south', move: 'sway' },
  { ms: 1500, look: 'stand', face: 'west', feeling: '📉' },
  { ms: 1100, look: 'stand', face: 'south', move: 'shrink', feeling: '😳' },
  { ms: 2200, look: 'stand', face: 'south', move: 'hops', feeling: pick(random, ['🎉', '🚀', '💡']), spark: true },
];
const attend = (face: 'north' | 'east' | 'west') => (random: () => number): Step[] => {
  const pose = (face === 'north' ? { look: 'stand', face, tuck: 7 } : { look: 'seat', face }) as Pick<Step, 'look' | 'face' | 'tuck'>;
  return [
    { ms: 3600 + random() * 2500, ...pose },
    { ms: 1200, ...pose, move: 'hop', feeling: pick(random, ['✋', '👏', '💡']) },
    ...(random() < 0.6 ? [{ ms: 4200, ...pose, move: 'nod', feeling: 'sleepy' }, { ms: 500, ...pose, move: 'startle', feeling: 'oh' }] as Step[] : []),
    { ms: 3000 + random() * 2000, ...pose, move: 'munch' },
    { ms: 1100, ...pose, move: 'giggle', feeling: pick(random, ['😆', '😌']) },
  ];
};
// The coffee machine never works the first time.
const brew = (random: () => number): Step[] => [
  { ms: 1800, look: 'stand', face: 'north', feeling: '🥱' },
  ...times(1 + Math.floor(random() * 2), (): Step[] => [
    { ms: 1300, look: 'stand', face: 'north', move: 'shiver' }, { ms: 700, look: 'stand', face: 'north', move: 'startle', feeling: '💥' },
  ]),
  { ms: 1100, look: 'stand', face: 'south', feeling: '😤' },
  { ms: 1900, look: 'stand', face: 'north', move: 'munch' },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'south', move: 'sway', feeling: '☕' },
];
const lunch = (face: 'east' | 'west', food: string) => (random: () => number): Step[] => [
  { ms: 4200 + random() * 2500, look: 'seat', face, move: 'munch', food },
  { ms: 1400, look: 'seat', face, move: 'giggle', feeling: pick(random, ['😂', '🤫', '😮']) },
  { ms: 3600 + random() * 2500, look: 'seat', face, move: 'munch', food },
];
const check = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north', feeling: '🤔' },
  { ms: 900, look: 'stand', face: 'north', move: 'startle', feeling: '⚡' },
  { ms: 2200, look: 'stand', face: 'north', move: 'dig' },
  { ms: 1400, look: 'stand', face: 'south', move: 'hop', feeling: '👍', spark: true },
];

// Never anyone important on the line.
const answer = (random: () => number): Step[] => [
  { ms: 3400 + random() * 2000, look: 'stand', face: 'south', tuck: 8, move: 'munch' },
  { ms: 900, look: 'stand', face: 'south', tuck: 8, move: 'startle', feeling: '📞' },
  { ms: 3600 + random() * 2000, look: 'phone', face: 'south', tuck: 8 },
  { ms: 1500, look: 'phone', face: 'south', tuck: 8, move: 'giggle', feeling: pick(random, ['🙄', '😂', '😴']) },
  { ms: 2600 + random() * 1500, look: 'phone', face: 'south', tuck: 8 },
];

const desks = [[8, 33], [19, 33], [30, 33], [8, 42.6], [19, 42.6], [30, 42.6]] as const;
const spots: Spot[] = [
  { id: 'desk', seats: [{ x: 8, y: 35.3, steps: type }] },
  { id: 'window desk', seats: [{ x: 30, y: 35.3, steps: type }] },
  { id: 'spinning chair', seats: [{ x: 19, y: 44.9, steps: whirl }] },
  { id: 'meeting', shared: true, seats: [
    { x: 92, y: 29.8, steps: present }, { x: 76, y: 40.4, steps: attend('north') }, { x: 82, y: 40.4, steps: attend('north') },
    { x: 71.4, y: 35.6, steps: attend('east') }, { x: 92.6, y: 35.6, steps: attend('west') },
  ] },
  { id: 'coffee machine', seats: [{ x: 75.4, y: 72.1, steps: brew }] },
  { id: 'lunch', shared: true, quiet: true, seats: [{ x: 77.5, y: 79.2, steps: lunch('east', 'salad') }, { x: 87.7, y: 79.2, steps: lunch('west', 'pasta') }] },
  { id: 'sofa', shared: true, quiet: true, seats: [{ x: 78.6, y: 53.3, steps: lounge(7) }, { x: 85.4, y: 53.3, steps: lounge(7) }] },
  { id: 'servers', seats: [{ x: 11, y: 60.6, steps: check }] },
  { id: 'front desk', seats: [{ x: 16, y: 74.9, steps: answer }] },
];

// Desks by the windows, a meeting room behind glass, a server room, and a break room at the front.
export const office: IndoorScene = {
  spots, floor: 'office', wall: 'office', ground: '#C6D3DE',
  rooms: [
    { x: 0, y: 23.5, width: 38, height: 23, floor: 'bedroom' }, { x: 63, y: 23.5, width: 37, height: 21.6, floor: 'home' },
    { x: 40, y: 45.6, width: 20, height: 9.6, floor: 'bedroom' }, { x: 0, y: 55, width: 30, height: 9.6, floor: 'booth' }, { x: 63, y: 66.6, width: 37, height: 19.2, floor: 'kitchen' },
  ],
  walls: [
    { x: 63, width: 37, base: 23.5, wall: 'blue' }, { x: 0, width: 30, base: 55, wall: 'office' }, partitionEnd(30, 63, 'office'),
    { x: 63, width: 37, base: 66.6, wall: 'kitchen' }, partitionEnd(63, 73, 'office'),
  ],
  edge: [door, window(8), window(19), window(30), bush(4, 84.6), bush(96.4, 84.6)],
  rugs: [inside('rug.slate', 50, 30), inside('rug.green', 82, 57), inside('rug.leaf', 36, 80)],
  pieces: [
    // Desks
    ...desks.flatMap(([x, y], i): Piece[] => [i % 3 === 1 ? put('furniture.town.desk', x, y) : inside('sideboard', x, y), inside('office.chair', x, y + 2.4)]),
    inside('cabinet', 41, 27.6), inside('plant.tall', 36, 34), lamp(36, 43), inside('whiteboard', 41, 38),
    // Meeting room behind glass
    ...partition(63, 20.4, 45.9), ...[66.6, 73.4, 89.6, 96.4].map((x) => inside('glass', x, 46)), inside('projector', 80, 27.9), inside('meeting.table', 82, 36.6),
    ...[76, 82, 88].map((x) => inside('stool', x, 40)), inside('chair.east', 71.4, 35.9), inside('chair.west', 92.6, 35.9), inside('plant.tall', 97, 30),
    // Servers
    ...partition(30, 51.9, 59.9), ...partition(63, 63.5, 69.9), inside('cabinet.glass', 23, 59.6), inside('case', 16.6, 59.6), inside('noticeboard', 22, 54.4),
    // Sofa corner
    inside('sofa.red', 78.6, 54), inside('sofa.red', 85.4, 54), inside('museum.bench', 82, 56.4), lamp(91, 54), inside('palm', 96, 57), inside('case.walnut', 95.6, 63), inside('plant.big', 72, 54),
    // Break room
    ...[70.4, 77.2].map((x) => inside('kitchen.cabinet', x, 70.6)), inside('kitchen.sink', 70.4, 68.9), inside('coffee.machine', 75.4, 68.9), inside('kitchen.shelf', 74, 66.4),
    inside('fridge', 82.4, 71), inside('cafe.cups', 87.6, 70.8), inside('dining.table', 82.6, 79.5), inside('chair.east', 77.5, 79.5), inside('chair.west', 87.7, 79.5), inside('plant.big', 95.6, 72),
    // Front desk and waiting bench
    inside('desk.checkout', 10, 75.6), inside('sideboard', 16, 75.6), inside('desk.register', 22, 75.6), inside('museum.bench', 36, 76.8), inside('plant.tall', 30.4, 76.8), inside('sofa.wide', 14, 84.4), lamp(22, 84),
  ],
  food: [inside('salad', 80.8, 78.2), inside('pasta', 84.4, 78.2), inside('coffee', 80, 34.6), inside('coffee', 86, 35), inside('telephone', 18, 74.6)],
  moving: [
    ...[5, 11].map((x): Piece => ['server', x, 58.8, 3.4]), ...[[8, 31.5], [30, 31.5], [8, 41.1], [30, 41.1]].map(([x, y]): Piece => ['computer', x!, y!, 3.4]),
    ['cuckoo', 58, 23.6, 3.4], ['coffee', 82, 55.4, 3.4],
  ],
};
