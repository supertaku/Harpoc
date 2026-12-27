import { gate, building, floor, goes, inside, live, put, round, run, sit, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, dreamUp, enjoy, humming, lookAround, numbers, pages, s, scroll, selfie, sell, wave, wish } from './acts';
import { at, lasts, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };
const bench: Pose = { look: 'phone', face: 'south', tuck: 7 };

// The machine always asks the same question, and the answer is always yes.
const withdraw: Act = (random) => [
  s(1500, { feeling: '💳' }), s(2200 + random() * 1500, { move: 'munch' }), s(1300, { face: 'south', feeling: '👀' }), s(1800, { move: 'munch' }),
  s(1500, { face: 'south', move: 'hops', feeling: pick(random, ['💵', '🪙', '💸']), spark: true }), s(1400, { face: 'south', feeling: '😌' }),
];
// In line at the machine: too close, then too far, then the time again.
const line: Act = (random) => [
  s(2400 + random() * 1500), s(1200, { feeling: '⌚' }), s(1400, { move: 'sway', feeling: '😮‍💨' }), s(1300, { look: 'phone', face: 'south' }), s(1200, { face: 'east', feeling: pick(random, ['👀', '🐦', '🚌']) }), s(2000 + random() * 1500, { move: 'sway' }),
];
// Nobody gets past without a nod.
const guard: Act = (random) => [
  s(3400 + random() * 2000), s(1100, { face: 'west', feeling: '👀' }), s(1100, { face: 'east', feeling: '👀' }), s(1300, { feeling: '👍' }), s(2400 + random() * 1500, { move: 'nod', feeling: 'sleepy' }), s(520, { move: 'startle', feeling: 'oh' }), s(1200),
];
const crumbs: Act = (random) => [
  s(3000 + random() * 1800, { move: 'munch', feeling: '🍞' }), s(1500, { move: 'giggle', feeling: '🐦' }), s(460, { move: 'startle', feeling: 'oh' }), s(1300, { move: 'shrink', feeling: '💩' }),
];
const hail: Act = (random) => [
  s(2400 + random() * 1500, { look: 'phone', face: 'south' }), s(1500, { move: 'hops', feeling: '🚕' }), s(1200, { face: 'east', feeling: '😮' }), s(1300, { move: 'shrink', feeling: '😤' }), s(2200, { look: 'phone', face: 'south' }),
];
const waiting: Act = (random) => [
  s(3000 + random() * 2000, { look: 'phone', face: 'south' }), s(1200, { face: 'west', feeling: '👀' }), s(1300, { feeling: '⌚' }), s(1600, { move: 'nod', feeling: 'sleepy' }), s(3000 + random() * 1500, { look: 'phone', face: 'south' }),
];
const busk: Act = (random) => [
  s(3600 + random() * 1500, { move: 'sway', feeling: '🎸' }), s(1100, { spin: true, feeling: 'music' }), s(3000 + random() * 1500, { move: 'sway', feeling: 'music' }), s(1400, { move: 'hops', feeling: pick(random, ['🪙', '👏', '🌹']), spark: true }),
];
const fountain = trip(112, 340, wish, dreamUp('🍀'));
const snack = trip(184, 262, () => [s(1500, { face: 'north', feeling: '😋' }), s(1700, { face: 'north', move: 'hops', feeling: '🍟' })], enjoy('🍟'));
const errands = trip(100, 208, () => [s(1700, { face: 'west', feeling: '👀' }), s(1500, { move: 'sway', feeling: '🤔' }), s(900, { move: 'startle', feeling: '💡' })]);
const window = trip(172, 116, () => [s(2600, { face: 'north', feeling: '🤤' }), s(1300, { face: 'north', move: 'hops', feeling: '🥐' })], enjoy('🥪'));

// A coin rolls out of the machine, across the street and around the fountain, and every head turns after it.
const coin = (): Scene => {
  const chase: Point[] = [[20, 130], [20, 146], [118, 146], [118, 228], [84, 252], [62, 292], [78, 332], [96, 338]];
  const there = 1500 + lasts(walk(chase, 66));
  const turns = (when: number, first: 'west' | 'north' | 'east' | 'south', then: 'west' | 'east' | 'south' | 'north') => at(when, [s(600, { look: 'stand', face: first, feeling: '👀' }), s(900, { look: 'stand', face: then, feeling: '😮' }), s(1300, { move: 'giggle', feeling: '😂' })]);
  const wishes = (when: number) => [...turns(when, 'north', 'east'), s(Math.max(200, there + 900 - when - 2800)), s(2400, { look: 'stand', move: 'nod', feeling: '🙏' }), s(1800, { look: 'stand', move: 'hops', feeling: pick(Math.random, ['✨', '🍀', '🌈']), spark: true })];
  return {
    name: 'coin',
    cast: {
      0: [s(900, { feeling: '💳' }), s(600, { face: 'south', move: 'startle', feeling: '😱' }), ...walk(chase, 66, { rush: false }), s(900, { face: 'east', move: 'shrink', feeling: '😭' }), s(2400, { face: 'east', move: 'nod', feeling: '🙏' }), s(1800, { face: 'south', move: 'hops', feeling: '🍀', spark: true }), ...walk([...chase].reverse(), 50)],
      1: turns(1500, 'south', 'east'), 2: turns(2200, 'west', 'east'), 3: turns(2700, 'west', 'south'), 4: turns(3000, 'west', 'south'), 5: turns(4500, 'east', 'south'), 6: turns(4200, 'west', 'south'),
      7: wishes(5500), 8: turns(5000, 'west', 'south'), 9: wishes(6200), 10: wishes(7000), 11: turns(6900, 'west', 'north'),
    },
    things: [{ emoji: '🪙', at: [[1000, 22, 118], [1400, 30, 140], [2700, 118, 146], [3900, 118, 226], [4700, 84, 250], [5500, 62, 290], [6300, 76, 330], [6800, 98, 336], [7050, 104, 306], [7300, 112, 290]] }, { emoji: '💦', at: [[7300, 112, 286], [7600, 112, 270], [8300, 112, 268]] }],
  };
};
// It starts with one guitar and one foot. Eight bars later nobody admits to anything.
const flashMob = (): Scene => {
  const start = 4600;
  const dance = (join: Step[], back: Step[], late = 0): Step[] => [
    ...join, s(Math.max(120, start - lasts(join)), { move: 'sway', feeling: 'music' }),
    s(990, { look: 'stand', face: 'west', move: 'hops' }), s(990, { look: 'stand', face: 'east', move: 'hops' }), s(880, { look: 'stand', spin: true, move: 'sway' }), s(1720, { look: 'stand', face: 'south', move: 'bounce', feeling: '🎶' }),
    s(990, { look: 'stand', face: 'east', move: 'hops' }), s(990, { look: 'stand', face: 'west', move: 'hops' }), s(880, { look: 'stand', spin: true, move: 'sway' }), s(1500 + late, { look: 'stand', face: 'south', move: 'hop', feeling: '🕺', spark: true }),
    ...back, s(2600, { look: 'phone', face: 'south', feeling: '😇' }),
  ];
  const goes = (...points: Point[]): [Step[], Step[]] => [walk(points, 44), walk([...points].reverse(), 44)];
  const [a, b] = goes([62, 368], [68, 362]), [c, d] = goes([32, 316], [32, 338]), [e, f] = goes([180, 306], [172, 322], [146, 346]);
  const film = (when: number) => at(when, [s(6500, { look: 'phone', face: 'south', feeling: '🤳' }), s(3000, { move: 'hops', feeling: '👏' })]);
  return {
    name: 'flash mob',
    cast: {
      8: dance([s(1700, { move: 'sway', feeling: '🎸' }), ...e], f), 10: dance([s(900), s(1500, { move: 'nod', feeling: '👂' })], []), 9: dance([s(1300, { feeling: '👀' }), ...a], b, 60), 7: dance([s(1700, { feeling: '👀' }), ...c], d, 120), 11: dance([s(2300, { feeling: '😏' })], [], 180),
      6: dance([s(3000, { feeling: '😮' })], []), 5: at(3200, [s(2400, { feeling: '😮' }), s(6600, { look: 'stand', move: 'hops', feeling: 'music' }), s(2600, { feeling: '😇' })]),
      2: at(5200, [s(2400, { move: 'shiver', feeling: '😑' }), s(1800, { move: 'sway' }), s(1300, { spin: true, move: 'hops', feeling: '🕺', spark: true }), s(520, { move: 'startle', feeling: 'oh' }), s(2600, { feeling: '😶' })]),
      1: film(4600), 3: film(4200), 4: film(5000), 0: at(6000, [s(2600, { face: 'south', feeling: '😮' }), s(2600, { face: 'south', move: 'hops', feeling: '👏' })]),
    },
    things: [[2200, 178, 270], [3400, 184, 268], [4600, 150, 300], [5800, 80, 320], [7000, 112, 322], [8200, 48, 300], [9400, 146, 306]].map(([ms, x, y], i): Thing => ({ emoji: i % 2 ? '🎵' : '🎶', at: [[ms!, x!, y!], [ms! + 1200, x! + 12, y! - 34], [ms! + 2300, x! - 4, y! - 70]] })),
  };
};
// Waiting for a bus is hard work. This one waits too, and then it doesn't.
const bus = (): Scene => {
  const run: Point[] = [[36, 236], [36, 250], [78, 248], [84, 208], [196, 206]];
  const sad = 6900 + lasts(walk(run, 104));
  const nudge = (when: number, face: 'west' | 'south' | 'north') => at(when, [s(2300, { face, move: 'hops', feeling: '🚌' }), s(1300, { face, feeling: '😬' }), s(1700, { face, move: 'giggle', feeling: '🙈' })]);
  return {
    name: 'bus',
    cast: {
      5: [s(1200, { feeling: '🥱' }), s(5000, { move: 'nod', feeling: 'sleepy' }), s(700, { look: 'stand', move: 'startle', feeling: 'oh' }), ...walk(run, 104, { feeling: '🏃' }), s(1500, { face: 'east', move: 'hops', feeling: '✋' }), s(1900, { move: 'shrink', feeling: '😮‍💨' }), s(1300, { feeling: '🐌' }), ...walk([...run].reverse(), 36)],
      6: nudge(3400, 'west'), 7: nudge(4200, 'north'), 3: at(3600, [s(2600, { face: 'south', move: 'hops', feeling: '👉' }), s(1500, { feeling: '🤦' })]), 2: at(5200, [s(1900, { face: 'south', feeling: '👋' }), s(1600, { feeling: '😶' })]),
      4: at(sad, [s(2400, { face: 'south', move: 'giggle', feeling: '😅' })]), 10: at(sad - 600, [s(2600, { face: 'north', feeling: '👀' })]),
    },
    things: [{ picture: 'bus', at: [[600, -70, 189], [2300, 30, 189], [2900, 52, 189], [6600, 52, 189], [7400, 90, 189], [9000, 300, 189]] }],
  };
};

// Bank Street at lunch hour. The bank and the bakery on one side, the square with its fountain on the other, and
// everybody else in between, on their way to somewhere.
export const downtown: Place = {
  ground: '#D3DED9', path: '#F1E6D2', callers: ['✉️', '📦', '🪙', '🌹'],
  floors: [
    floor('terrain.town.pale', 0, 88, 216, 60), floor('terrain.road.asphalt', 0, 148, 216, 44), floor('terrain.town.pale', 0, 192, 216, 24), floor('terrain.grass.default', 0, 216, 216, 252, 0.8),
  ],
  strips: [
    run('stone', 1.8, [0, 148], [216, 148]), run('stone', 1.8, [0, 192], [216, 192]), ...[14, 50, 86, 156, 192].map((x) => run('stone', 1.6, [x, 170], [x + 16, 170])),
    // Paths from the corners meet around the fountain
    ...gate(98), run('path', 24, [117, 227], [112, 288]), run('path', 22, [-10, 238], [112, 290], [226, 402]), run('path', 22, [226, 226], [112, 288], [-10, 392]), run('path', 36, [112, 288], [112, 480]), round('path', 112, 290, 62, 50),
  ],
  signs: [{ text: 'BANK', x: 73, y: 47 }],
  rugs: [put('terrain.road.crosswalk', 118, 191), put('terrain.road.crosswalk', 118, 176), inside('rug.runner', 73, 109)],
  pieces: [
    building('studio', 172, 40), building('hotel', -8, 98), building('bread', 188, 97),
    // In front of the bank
    put('news', 14, 110), put('topiary', 44, 104), put('topiary', 102, 104), inside('rope', 73, 122), put('citylight', 122, 140), put('mailbox', 208, 118), put('menu', 172, 104),
    // Along the kerb
    put('busstop', 38, 240), put('citylight', 88, 214), put('signal', 142, 212), put('hydrant', 98, 214), put('fries', 184, 246), put('bin', 208, 214),
    // The square
    put('elm', 14, 292), put('benchlong', 32, 322), put('daisies', 40, 268), put('daisies', 176, 268), put('pear', 212, 326), put('amp', 166, 310), put('planter', 72, 236), put('planter', 152, 236),
    put('flowercart', 186, 374), put('redflowers', 206, 374), put('bush', 68, 432), put('pear', 196, 466), put('petunia', 150, 386),
  ],
  food: [],
  life: [live('bigfountain', 112, 322), live('pigeon', 38, 360), live('pigeon', 84, 354), live('pigeon', 44, 372)],
  traffic: [{ y: 188, cars: ['taxi', 'carblue', 'van', 'carred', 'bus', 'car'] }],
  seats: [
    sit(20, 130, across, [[20, 146]], withdraw, numbers),
    goes(sit(56, 137, { look: 'stand', face: 'west' }, [[56, 146]], line, call), window),
    sit(94, 118, stand, [[94, 146]], guard, wave),
    goes(sit(146, 136, { look: 'phone', face: 'south' }, [[146, 146]], hail, call, numbers), window),
    goes(sit(190, 126, stand, [[190, 146]], enjoy('🥪'), busy('🥐', '😋'), scroll), errands, window),
    goes(sit(36, 236, bench, [[36, 250]], waiting, pages, scroll), snack),
    sit(150, 242, { look: 'stand', face: 'east' }, [[150, 252]], enjoy('🍟'), lookAround, wave),
    goes(sit(32, 316, bench, [[32, 332]], pages, call, scroll), fountain, snack),
    sit(180, 306, stand, [[176, 316]], busk, humming),
    goes(sit(62, 368, stand, [[72, 372]], crumbs, scroll, lookAround), fountain),
    goes(sit(103, 362, { look: 'phone', face: 'south' }, [[112, 368]], selfie, lookAround, wish), snack),
    sit(166, 372, stand, [[150, 376]], sell('💐'), busy('🌷', '🐝'), wave),
  ],
  ways: [
    [[-16, 146], [118, 146], [232, 146]], [[118, 146], [118, 206]], [[-16, 206], [118, 206], [232, 206]], [[172, 116], [172, 146]],
    [[118, 206], [118, 228], [150, 252], [153, 290], [146, 332], [112, 340], [78, 332], [62, 292], [84, 252], [118, 228]], [[36, 250], [84, 252]], [[32, 332], [78, 332]], [[112, 340], [124, 352], [124, 480]], [[146, 332], [176, 322]], [[150, 252], [184, 262]],
  ],
  crossing: 118,
  rhythm: { stay: [14, 40], pace: 50, up: 4, strangers: [2, 5] },
  passers: [
    // Along the shops, over the crossing, through the square, and somebody in a hurry
    { way: [[-16, 146], [232, 146]], pace: 48 },
    { way: [[232, 146], [118, 146], [118, 228], [84, 252], [62, 292], [78, 332], [112, 340], [124, 352], [124, 480]], stops: { 1: () => [s(1500, { face: 'south', feeling: '🚦' })] }, pace: 44 },
    { way: [[124, 480], [124, 352], [146, 332], [153, 290], [150, 252], [118, 226], [118, 206], [-16, 206]], stops: { 2: () => [s(1900, { face: 'west', feeling: '😮' })] }, pace: 40 },
    { way: [[-16, 204], [232, 204]], pace: 84 },
  ],
  scenes: [coin, flashMob, bus],
};
