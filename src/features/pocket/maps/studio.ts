import { lounge, on, pick, piano, roomPixel, times, type Spot, type Step } from '../steps';
import { bush, lamp, door, window, type IndoorScene } from './indoorKit';
import type { Piece } from './kit';
import { inside, partition, partitionEnd } from './partitions';

// A solo gets faster until somebody drops a stick.
const drum = (random: () => number): Step[] => [
  { ms: 800, look: 'stand', face: 'south', tuck: 9, move: 'stretch' },
  { ms: 3400 + random() * 1500, look: 'stand', face: 'south', tuck: 9, move: 'munch', feeling: 'music' },
  { ms: 2600, look: 'stand', face: 'south', tuck: 9, move: 'hops', feeling: '🥁' },
  { ms: 1800, look: 'stand', face: 'south', tuck: 9, move: 'shiver', feeling: '🔥' },
  random() < 0.5
    ? { ms: 1300, look: 'stand', face: 'south', tuck: 9, move: 'startle', feeling: '😳' }
    : { ms: 1300, look: 'stand', face: 'south', tuck: 9, move: 'hop', feeling: '😎', spark: true },
  { ms: 2400 + random() * 1200, look: 'stand', face: 'south', tuck: 9, move: 'munch' },
];
const strum = (random: () => number): Step[] => [
  { ms: 1000, look: 'stand', face: 'south', feeling: '🎸' },
  { ms: 3600 + random() * 1500, look: 'stand', face: 'south', move: 'sway', feeling: 'music' },
  { ms: 1300, look: 'stand', face: 'south', move: 'startle', feeling: '⚡' },
  { ms: 2600 + random() * 1200, look: 'stand', face: 'west', move: 'wobble', feeling: '🎸' },
  { ms: 1500, look: 'stand', spin: true, move: 'hops', feeling: '🤘', spark: true },
];
const sing = (face: 'east' | 'west' | 'south') => (random: () => number): Step[] => [
  { ms: 900, look: 'stand', face, move: 'sneeze', feeling: '🎤' },
  { ms: 3800 + random() * 1500, look: 'stand', face, move: 'sway', feeling: 'music' },
  { ms: 1700, look: 'stand', face, move: 'stretch', feeling: '🌟' },
  ...(random() < 0.4 ? [{ ms: 1200, look: 'stand', face: 'south', move: 'shrink', feeling: '🤭' } as Step] : []),
  { ms: 3000 + random() * 1200, look: 'stand', face, move: 'sway', feeling: 'music' },
  { ms: 1000, look: 'stand', face: 'south', move: 'hop', feeling: '😊' },
];
const cheer = (random: () => number): Step[] => [
  { ms: 3000 + random() * 1500, look: 'stand', face: 'north', move: 'sway' },
  { ms: 1500, look: 'stand', face: 'north', move: 'hops', feeling: pick(random, ['👏', '🤩', 'love']) },
  { ms: 3000 + random() * 1500, look: 'stand', face: 'north', move: 'giggle' },
  { ms: 1500, look: 'stand', face: 'north', move: 'hops', feeling: pick(random, ['🙌', '🎉', '👏']), spark: true },
];
const mix = (random: () => number): Step[] => [
  { ms: 3400 + random() * 2000, look: 'stand', face: 'north', tuck: 5, move: 'munch', feeling: '🎧' },
  { ms: 1200, look: 'stand', face: 'north', tuck: 5, move: 'startle', feeling: '🙉' },
  { ms: 2800 + random() * 1500, look: 'stand', face: 'north', tuck: 5, move: 'dig' },
  { ms: 1500, look: 'stand', face: 'north', tuck: 5, move: 'hop', feeling: '👌' },
];
const dance = (first: number) => (random: () => number): Step[] => times(3, (i): Step[] => [
  { ms: 1720 + random() * 500, look: 'stand', face: (['west', 'south', 'east'] as const)[(first + i) % 3], move: 'hops', feeling: i ? undefined : 'music' },
  { ms: 1320, look: 'stand', spin: true, move: 'sway' },
]).concat(random() < 0.35
  ? [{ ms: 1500, look: 'stand', face: 'south', move: 'flop', feeling: '😵' }, { ms: 900, look: 'stand', face: 'south', move: 'hop', feeling: '😅', puff: true }]
  : [{ ms: 1500, look: 'stand', face: 'south', move: 'hop', feeling: pick(random, ['🕺', '💃', '✨']), spark: true }]);
const pluck = (random: () => number): Step[] => [
  { ms: 5200 + random() * 3000, look: 'stand', face: 'west', move: 'sway', feeling: 'music' },
  { ms: 1500, look: 'stand', face: 'west', feeling: '😌' },
  { ms: 3600 + random() * 2000, look: 'stand', face: 'west', move: 'sway' },
];

const drums = on(roomPixel, 23, 31.4, 48, 32);
const spots: Spot[] = [
  { id: 'drums', seats: [{ ...drums(22, 17), steps: drum }] },
  { id: 'guitar', seats: [{ x: 33, y: 37.6, steps: strum }] },
  { id: 'singer', seats: [{ x: 20.4, y: 39.4, steps: sing('east') }] },
  { id: 'piano', seats: [{ x: 8, y: 35.3, steps: piano }] },
  { id: 'crowd', shared: true, seats: [{ x: 17, y: 50.2, steps: cheer }, { x: 27, y: 51.4, steps: cheer }] },
  { id: 'recording', shared: true, seats: [{ x: 78.6, y: 34.4, steps: sing('east') }, { x: 91, y: 33.7, steps: piano }] },
  { id: 'mixing desk', seats: [{ x: 85, y: 53.7, steps: mix }] },
  { id: 'listening sofa', shared: true, quiet: true, seats: [{ x: 8.6, y: 73.8, steps: lounge(7) }, { x: 15.4, y: 73.8, steps: lounge(7) }] },
  { id: 'harp', quiet: true, seats: [{ x: 31.6, y: 74.4, steps: pluck }] },
  { id: 'dance floor', shared: true, seats: [{ x: 73, y: 74.6, steps: dance(0) }, { x: 82, y: 78.4, steps: dance(1) }, { x: 90, y: 74.2, steps: dance(2) }] },
];

// The speakers underneath keep people from walking through the moving ones.
const amplifiers = [[30.6, 28.6], [38.6, 42.6], [66, 70.8], [69.4, 70.8]] as const;

// A stage with its crowd, a recording booth behind glass, a sofa to listen from and a dance floor.
export const studio: IndoorScene = {
  spots, floor: 'studio', wall: 'studio', ground: '#ABA3B8',
  rooms: [
    { x: 0, y: 23.5, width: 41, height: 20, floor: 'stage' }, { x: 0, y: 43.5, width: 41, height: 0.9, floor: 'oak' },
    { x: 60, y: 23.5, width: 40, height: 21.6, floor: 'booth' }, { x: 40, y: 46.6, width: 20, height: 9.5, floor: 'velvet' },
    { x: 0, y: 66, width: 38, height: 19.8, floor: 'library' }, { x: 62, y: 66, width: 38, height: 19.8, floor: 'velvet' },
  ],
  walls: [
    { x: 0, width: 41, base: 23.5, wall: 'red' }, { x: 60, width: 40, base: 23.5, wall: 'acoustic' },
    { x: 0, width: 38, base: 66, wall: 'home' }, partitionEnd(38, 74, 'studio'), { x: 62, width: 38, base: 66, wall: 'acoustic' },
  ],
  edge: [door, window(6, 'curtain.red'), window(35, 'curtain.red'), bush(3.6, 84.8), bush(96.4, 84.8)],
  rugs: [inside('rug.red', 12, 79), inside('rug.runner', 50, 30), inside('rug.runner', 50, 40), inside('rug.runner', 50, 60), inside('rug.runner', 50, 70), inside('rug.slate', 80, 36.6)],
  pieces: [
    // Stage
    inside('drums.red', 23, 31.4), inside('piano', 8, 32.6), inside('piano.stool', 8, 34.9), inside('microphone', 23, 40), inside('guitar.electric', 36.4, 37.6), inside('guitar', 38.6, 31),
    inside('speaker', 14, 28.6), inside('studio.light', 3, 41.8), ...amplifiers.map(([x, y]) => inside('speaker', x, y)),
    inside('rope', 9, 47), inside('rope', 28, 47), inside('museum.bench', 13, 59.4), inside('museum.bench', 28, 59.4), inside('plant.tall', 3.4, 59),
    // Recording booth
    ...partition(60, 20.4, 45.9), ...[63.6, 76.2, 83, 89.8, 96.4].map((x) => inside('glass', x, 46)),
    inside('microphone', 81.4, 35), inside('keyboard', 91, 31.4), inside('piano.stool', 91, 33.4), inside('guitar', 66, 30.6), inside('guitar.electric', 70, 30.6), inside('studio.light', 74.4, 29.6), lamp(97, 38), inside('armchair.grey', 66, 38),
    // Mixing desk
    inside('workstation.mic', 85, 51.4), inside('stool', 85, 53.6), inside('speaker', 77, 52), inside('speaker', 93, 52), inside('plant.big', 96, 59),
    // Listening room
    ...partition(38, 62.9, 71), inside('sofa.red', 8.6, 74.5), inside('sofa.red', 15.4, 74.5), inside('sideboard', 12, 80), inside('armchair.tan', 23.4, 79.4), lamp(21.6, 73), inside('harp', 27, 74.6),
    inside('bookshelf', 5, 70.2), inside('case', 33, 70.2), inside('plant.tall', 35, 84.6), inside('painting.wave', 12, 65.4), inside('painting.abstract', 22, 65.4),
    // Dance floor
    inside('plant.big', 65.6, 84.8), inside('studio.light', 95.6, 71), inside('office.picture', 90, 65.4),
  ],
  moving: [
    ...amplifiers.map(([x, y]): Piece => ['amplifier', x, y, 3.4]), ['wallpiano', 81, 69, 6.8],
    ['screens', 85, 49.6, 13.6], ['coffee', 12, 78.4, 3.4], ['cuckoo', 56, 23.6, 3.4],
  ],
};
