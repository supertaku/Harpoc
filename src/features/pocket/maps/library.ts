import { lounge, pick, type Spot, type Step } from '../steps';
import { bush, lamp, door, window, type IndoorScene } from './indoorKit';
import type { Piece } from './kit';
import { inside, partition, partitionEnd } from './partitions';

const ladder = { x: 21.2, y: 36.4 };
// Up for one book, a wobble at the top, and down again.
const climb = (random: () => number): Step[] => [
  { ms: 1400, look: 'stand', face: 'north', feeling: '🤔' },
  { ms: 1300, look: 'walk', face: 'north', to: { x: ladder.x, y: ladder.y - 2.2 } },
  { ms: 1500 + random() * 800, look: 'stand', face: 'north', move: 'stretch' },
  { ms: 1300, look: 'stand', face: 'north', move: 'wobble', feeling: '😱' },
  { ms: 420, look: 'stand', face: 'south', to: ladder, rush: true, puff: true, move: 'hop' },
  { ms: 900, look: 'stand', face: 'south', move: 'hop', feeling: pick(random, ['📕', '📗', '📘']), spark: true },
  { ms: 5000 + random() * 3000, look: 'read', face: 'south' },
];
const study = (face: 'east' | 'west') => (random: () => number): Step[] => [
  { ms: 4200 + random() * 2500, look: 'seat', face, move: 'munch' },
  { ms: 1300, look: 'seat', face, feeling: pick(random, ['💡', 'what', '🤓']) },
  { ms: 3600 + random() * 2500, look: 'seat', face, move: 'munch' },
  ...(random() < 0.6 ? [
    { ms: 4600, look: 'seat', face, move: 'nod', feeling: 'sleepy' }, { ms: 500, look: 'seat', face, move: 'startle', feeling: 'oh' },
  ] as Step[] : []),
  { ms: 1200, look: 'seat', face, move: 'stretch' },
];
const librarian = (random: () => number): Step[] => [
  { ms: 4200 + random() * 2000, look: 'stand', face: 'south', tuck: 8, move: 'munch' },
  { ms: 700, look: 'stand', face: 'west', tuck: 8 },
  { ms: 1700, look: 'stand', face: 'west', tuck: 8, move: 'hop', feeling: '🤫' },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'south', tuck: 8, move: 'munch' },
  { ms: 3400, look: 'stand', face: 'south', tuck: 8, move: 'nod', feeling: 'sleepy' },
  { ms: 500, look: 'stand', face: 'south', tuck: 8, move: 'startle', feeling: 'oh' },
];
const tell = (random: () => number): Step[] => [
  { ms: 5000 + random() * 2000, look: 'read', face: 'south', tuck: 6 },
  { ms: 1400, look: 'read', face: 'south', tuck: 6, move: 'wobble', feeling: pick(random, ['🐉', '🐺', '👻']) },
  { ms: 4500 + random() * 2000, look: 'read', face: 'south', tuck: 6 },
  { ms: 1500, look: 'read', face: 'south', tuck: 6, move: 'giggle', feeling: pick(random, ['🏰', '🌟', '🦄']) },
];
const listen = (face: 'east' | 'west') => (random: () => number): Step[] => [
  { ms: 4500 + random() * 2500, look: 'sit', face },
  { ms: 1500, look: 'sit', face, move: 'hop', feeling: pick(random, ['😮', '😱', 'oh']) },
  { ms: 4000 + random() * 2500, look: 'sit', face },
  { ms: 1500, look: 'sit', face, move: 'giggle', feeling: pick(random, ['love', '😂', '🤩']) },
];
// A very old book that turns its own pages.
const wonder = (random: () => number): Step[] => [
  { ms: 3000 + random() * 1500, look: 'stand', face: 'north' },
  { ms: 520, look: 'stand', face: 'north', move: 'startle', feeling: 'oh' },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'shiver' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '✨', spark: true },
];

const spots: Spot[] = [
  { id: 'ladder', seats: [{ ...ladder, steps: climb }] },
  { id: 'fireside', shared: true, quiet: true, seats: [{ x: 74, y: 31.2, steps: lounge(7) }, { x: 91.6, y: 31.2, steps: lounge(7) }] },
  { id: 'reading sofa', shared: true, quiet: true, seats: [{ x: 80.6, y: 37.9, steps: lounge(7) }, { x: 86.6, y: 37.9, steps: lounge(7) }] },
  { id: 'study table', shared: true, quiet: true, seats: [{ x: 71.8, y: 50.4, steps: study('east') }, { x: 82.4, y: 50.4, steps: study('west') }] },
  { id: 'long table', shared: true, quiet: true, seats: [{ x: 71.8, y: 58.4, steps: study('east') }, { x: 82.4, y: 58.4, steps: study('west') }] },
  { id: 'front desk', seats: [{ x: 68, y: 70.5, steps: librarian }] },
  { id: 'story time', shared: true, seats: [{ x: 17, y: 74.6, steps: tell }, { x: 11, y: 78.6, steps: listen('east') }, { x: 17.6, y: 80.6, steps: listen('west') }, { x: 23.6, y: 78.8, steps: listen('west') }] },
  { id: 'old book', seats: [{ x: 88, y: 76.4, steps: wonder }] },
];

// One long row of shelves, starting at x.
const shelves = (x: number, y: number, count: number, first = 0): Piece[] =>
  Array.from({ length: count }, (_, i) => inside((i + first) % 2 ? 'shelf.blue' : 'bookshelf', x + i * 6.7, y));
const desk = (x: number, y: number) => [inside('study.left', x - 3.4, y), inside('study.right', x + 3.4, y)];

// Aisles of tall shelves on one side, a fireside room and study tables on the other, and a corner for stories.
export const library: IndoorScene = {
  spots, floor: 'oak', wall: 'library', ground: '#5E3F1E',
  rooms: [{ x: 62, y: 23.5, width: 38, height: 18.4, floor: 'bedroom' }, { x: 0, y: 67.6, width: 34, height: 18.2, floor: 'cafe' }, { x: 39.6, y: 43.8, width: 20.8, height: 12.6, floor: 'library' }],
  walls: [
    { x: 62, width: 38, base: 23.5, wall: 'cafe' }, partitionEnd(62, 35, 'library'), { x: 72, width: 28, base: 45, wall: 'library' },
    { x: 0, width: 34, base: 67.6, wall: 'playroom' }, partitionEnd(34, 77, 'library'),
  ],
  edge: [door, window(70, 'curtain.tan'), window(95, 'curtain.tan'), bush(3.6, 84.6), bush(96.4, 84.6)],
  rugs: [inside('rug.tall', 50, 36), inside('rug.tall', 50, 42.2), inside('rug.tall', 50, 63.4), inside('rug.tall', 50, 69.6), inside('rug.leaf', 88, 77.6), inside('rug.green', 83.6, 35.4), inside('rug.round', 17, 79), inside('rug.town', 24, 85)],
  pieces: [
    ...partition(62, 20.4, 31.9), ...partition(34, 64.5, 73.9),
    // Aisles
    ...shelves(4.4, 27.6, 5), ...shelves(7.8, 35.6, 4, 1), ...shelves(4.4, 43.4, 4), ...shelves(7.8, 51.2, 4, 1), ...shelves(4.4, 59, 4),
    inside('ladder', ladder.x, 36.2), inside('globe', 30.6, 43), lamp(35, 51), inside('plant.tall', 30.6, 59),
    // Fireside
    inside('armchair.tan', 74, 32), inside('armchair.tan', 91.6, 32), inside('sofa.red', 80.6, 38.6), inside('sofa.red', 86.6, 38.6), lamp(96.6, 31.4), lamp(66.4, 31.4),
    inside('plant.big', 95.6, 38.8), inside('bookshelf', 69, 27.6),
    // Study
    ...desk(77.1, 51.4), ...desk(77.1, 59.4), inside('map', 80, 44.4), inside('noticeboard', 89, 43.8), ...shelves(95.6, 51.4, 1), lamp(90, 58.6), inside('museum.bench', 42, 71), inside('museum.bench', 42, 81), inside('plant.big', 96, 63),
    // Front desk
    inside('desk.checkout', 62, 71.2), inside('sideboard', 68, 71.2), inside('desk.register', 74, 71.2), inside('plant.tall', 80, 70.6),
    // Stories
    inside('armchair.tan', 17, 75.4), ...shelves(4.6, 72, 1, 1), inside('teddy', 28.6, 73), inside('stool', 6, 80),
    inside('case', 66, 84.6), inside('case.walnut', 72.6, 84.6), inside('case', 79.2, 84.6), inside('sideboard', 88, 74.8),
  ],
  moving: [['hearth', 83, 28.2, 6.8], ['cuckoo', 42, 23.6, 3.4], ['toybox', 11, 72.4, 3.4], ['spellbook', 88, 73.4, 6.8], ['aquarium', 96, 74.8, 6.8]],
};
