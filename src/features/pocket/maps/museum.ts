import { lounge, pick, type Spot, type Step } from '../steps';
import { bush, door, type IndoorScene } from './indoorKit';
import type { Piece } from './kit';
import { inside, partition } from './partitions';

// Stands as still as the statue, for as long as it lasts.
const pose = (random: () => number): Step[] => [
  { ms: 1300, look: 'stand', face: 'west', feeling: '🤔' },
  { ms: 900, look: 'stand', face: 'south', move: 'stretch' },
  { ms: 5200 + random() * 2500, look: 'stand', face: 'south', feeling: '🗿' },
  { ms: 1600, look: 'stand', face: 'south', move: 'wobble', feeling: '😣' },
  { ms: 1500, look: 'stand', face: 'south', move: 'giggle', feeling: '😂' },
];
const compare = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1200, look: 'stand', face: 'west', feeling: '🤨' },
  { ms: 1200, look: 'stand', face: 'north' },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'south', feeling: '🗿' },
  { ms: 1600, look: 'stand', face: 'west', move: 'hops', feeling: pick(random, ['😆', '👏', '🤩']) },
];
const admire = (thought: string) => (random: () => number): Step[] => [
  { ms: 3000 + random() * 2000, look: 'stand', face: 'north' },
  { ms: 2200, look: 'stand', face: 'north', move: 'wobble', feeling: 'what' },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'munch' },
  { ms: 1500, look: 'stand', face: 'north', move: 'hop', feeling: pick(random, [thought, 'love', '😮']) },
];
const paint = (random: () => number): Step[] => [
  { ms: 1300, look: 'stand', face: 'north', feeling: '🤔' },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'north', move: 'dig', feeling: '🎨' },
  { ms: 1200, look: 'stand', face: 'east' },
  { ms: 3200 + random() * 2000, look: 'stand', face: 'north', move: 'dig' },
  { ms: 1700, look: 'stand', face: 'south', move: 'hop', feeling: pick(random, ['😬', '🤩', '😅']), spark: true },
];
// Nothing ever happens here, says the guard.
const guard = (random: () => number): Step[] => [
  { ms: 2600 + random() * 1500, look: 'stand', face: 'west' },
  { ms: 2200, look: 'stand', face: 'south', move: 'stretch', feeling: '🥱' },
  { ms: 6800 + random() * 4000, look: 'stand', face: 'south', move: 'nod', feeling: 'sleepy' },
  { ms: 520, look: 'stand', face: 'south', move: 'startle', feeling: 'oh' },
  { ms: 900, look: 'stand', face: 'east', feeling: '👀' },
  { ms: 900, look: 'stand', face: 'west', feeling: '👀' },
  { ms: 1500, look: 'stand', face: 'south', feeling: '😌' },
];
const roar = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north', feeling: '🦖' },
  { ms: 520, look: 'stand', face: 'north', move: 'startle', feeling: '😱' },
  { ms: 1300, look: 'stand', face: 'north', move: 'shiver' },
  { ms: 1500, look: 'stand', face: 'south', move: 'hops', feeling: '😤' },
  { ms: 2600 + random() * 1500, look: 'stand', face: 'north', move: 'sway' },
  { ms: 1300, look: 'stand', face: 'north', move: 'giggle', feeling: pick(random, ['😂', '🤩']) },
];
const ticket = (random: () => number): Step[] => [
  { ms: 2400 + random() * 1500, look: 'stand', face: 'north' },
  { ms: 1300, look: 'stand', face: 'north', move: 'hops' },
  { ms: 1700, look: 'stand', face: 'south', move: 'hop', feeling: '🎟️', spark: true },
];

const spots: Spot[] = [
  { id: 'statue pose', shared: true, seats: [{ x: 13.6, y: 33.6, steps: pose }, { x: 20, y: 34.4, steps: compare }] },
  { id: 'old pots', seats: [{ x: 27.4, y: 32, steps: admire('🏺') }] },
  { id: 'paintings', shared: true, seats: [{ x: 76, y: 27.6, steps: admire('😌') }, { x: 87, y: 27.6, steps: admire('🌌') }] },
  { id: 'easel', seats: [{ x: 74.4, y: 40.2, steps: paint }] },
  { id: 'gallery bench', shared: true, quiet: true, seats: [{ x: 88.4, y: 38.9, steps: lounge(6) }, { x: 92.4, y: 38.9, steps: lounge(6) }] },
  { id: 'guard', quiet: true, seats: [{ x: 62.4, y: 42.6, steps: guard }] },
  { id: 'big skeleton', shared: true, seats: [{ x: 45, y: 45.6, steps: roar }, { x: 55, y: 45.6, steps: admire('🦴') }] },
  { id: 'dinosaur', shared: true, seats: [{ x: 12, y: 82, steps: roar }, { x: 20, y: 82, steps: roar }] },
  { id: 'butterflies', quiet: true, seats: [{ x: 90.6, y: 70.6, steps: admire('🦋') }] },
  { id: 'tickets', seats: [{ x: 9, y: 62.2, steps: ticket }] },
];

const rope = (x: number, y: number) => inside('rope', x, y);

// Three galleries joined by arches, around one enormous skeleton.
export const museum: IndoorScene = {
  spots, floor: 'marble', wall: 'museum', ground: '#D8D2D6',
  rooms: [
    { x: 0, y: 23.5, width: 33, height: 22.2, floor: 'museum' }, { x: 67, y: 23.5, width: 33, height: 22.2, floor: 'home' },
    { x: 0, y: 66, width: 100, height: 19.8, floor: 'library' },
  ],
  walls: [
    { x: 0, width: 33, base: 23.5, wall: 'red' }, { x: 67, width: 33, base: 23.5, wall: 'blue' },
    ...[0, 67].flatMap((x) => [{ x, width: 14, base: 48.6, wall: 'museum' }, { x: x + 20.6, width: 12.4, base: 48.6, wall: 'museum' }]),
    { x: 0, width: 39.4, base: 66, wall: 'museum' }, { x: 60.6, width: 39.4, base: 66, wall: 'museum' },
  ],
  edge: [door, bush(3.6, 84.8), bush(96.4, 84.8)],
  rugs: [
    inside('rug.runner', 50, 26.4), inside('rug.long', 17.3, 40.6), inside('rug.blue', 84, 43), inside('rug.runner', 50, 60), inside('rug.runner', 50, 74),
    ...[17.3, 84.3].map((x) => inside('arch', x, 48.8)), ...[43.2, 50, 56.8].map((x) => inside('arch', x, 66.2)),
  ],
  pieces: [
    ...partition(33, 20.4, 48.4), ...partition(67, 20.4, 48.4),
    // Statues and pots
    inside('statue', 7.4, 33.4), inside('artifact', 5, 27.8), inside('statue', 14, 27.8), inside('museum.vase', 23, 28.6), inside('museum.vase.pink', 29.4, 28.6), inside('museum.sign', 3.4, 34),
    inside('museum.vase.pink', 5, 43.4), inside('artifact', 28.6, 43.4), inside('museum.bench', 17.3, 38.4),
    // Paintings
    inside('painting.landscape', 70.6, 22.9), inside('painting.lady', 76, 24.2), inside('painting.wave', 81.6, 22.9), inside('painting.stars', 87.4, 23.5), inside('painting.abstract', 94, 22.9),
    inside('easel', 74.4, 37.6), inside('museum.bench', 90.4, 39.4), inside('museum.vase', 96, 32), inside('museum.sign', 71, 28.6), rope(84, 32),
    // The skeleton
    inside('skeleton', 50, 41.4), rope(44.6, 43.4), rope(55.4, 43.4),
    // Tickets and souvenirs
    inside('ticket', 13, 59.6), inside('fossil.case', 93.6, 58), inside('museum.bench', 76, 58.6), inside('palm', 30, 54.4), inside('palm', 70, 54.4),
    // Dinosaurs and butterflies
    inside('dinosaur', 16, 77.6), rope(16, 79.6), inside('fossil', 72, 74), inside('fossil.case', 33, 73.6), inside('museum.sign', 63, 74),
    inside('butterflies', 84, 66.2), inside('butterflies', 90.6, 66.2), inside('museum.bench', 78, 82), inside('museum.vase', 90, 80), inside('statue', 38, 84), inside('statue', 62, 84), rope(72, 76),
  ],
  moving: [['camera', 36.4, 22, 3.4], ['camera', 63, 22, 3.4], ['cuckoo', 58, 23.6, 3.4]] satisfies Piece[],
};
