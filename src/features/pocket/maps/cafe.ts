import { divider, flip, floor, glass, goes, home, inside, lamp, live, put, run, sit, spot, tiles, trip, wall, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, dreamUp, enjoy, humming, muted, pages, s, scroll, selfie, wave } from './acts';
import { at, lasts, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

type Loose = Omit<Step, 'ms'>;

const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };
const across: Pose = { look: 'stand', face: 'north' };

// Behind the counter nobody ever stands still: order, machine, cup, customer.
const barista = (home: number, machine: number): Act => (random) => [
  s(1500, { feeling: '💬' }), s(900, { feeling: '👍' }),
  { ms: 700, look: 'walk', to: spot(machine, 112), tuck: 5 }, s(2600 + random() * 1200, { look: 'stand', face: 'north', tuck: 5, move: 'shiver' }), s(700, { look: 'stand', tuck: 5, carry: '☕' }),
  { ms: 800, look: 'walk', to: spot(home, 112), tuck: 5, carry: '☕' }, s(1200, { look: 'stand', tuck: 5, move: 'hops', carry: '☕', feeling: pick(random, ['😊', '✨', 'love']) }),
];
const scoop: Act = (random) => [
  s(1500, { feeling: pick(random, ['🍓', '🍫', '🍋']) }), s(2300, { move: 'dig' }), s(900, { move: 'hop', carry: '🍨', spark: true }), s(2000 + random() * 1500, { move: 'sway', feeling: 'music' }),
];
// In line: shuffle, look at the board, change your mind, check the time.
const queue: Act = (random) => [
  s(2600 + random() * 1500), s(1300, { move: 'sway', feeling: '🤔' }), s(1300, { look: 'phone', face: 'south' }), s(1100, { move: 'hop', feeling: pick(random, ['☕', '🍰', '🥐']) }), s(2200 + random() * 1500, { move: 'sway' }),
];
// Shows a picture across the table. It is always the cat.
const show: Act = (random) => [
  s(2400 + random() * 1500, { move: 'munch' }), s(1300, { move: 'hops', feeling: '📱' }), s(1500, { move: 'giggle', feeling: pick(random, ['🐱', '😂', '🤣']) }), s(1200, { feeling: 'love' }), s(2600 + random() * 1500, { move: 'munch' }),
];
const gossip: Act = (random) => [
  s(1500, { feeling: '🤫' }), s(1800 + random() * 900, { move: 'munch', feeling: '💬' }), s(1200, { feeling: '😱' }), s(1700, { move: 'giggle', feeling: '😂' }), s(2400 + random() * 1500, { move: 'munch' }),
];
const golive: Act = (random) => [
  s(1100, { feeling: '🔴' }), s(1500, { move: 'hops', feeling: '👋' }), s(2800 + random() * 1500, { move: 'munch', feeling: '💬' }), s(1500, { move: 'startle', feeling: '❤️' }), s(1700, { move: 'hops', feeling: pick(random, ['🔥', '🎉', '👍']), spark: true }), s(1300, { move: 'giggle', feeling: '😊' }),
];
const sing: Act = (random) => [
  s(1300, { feeling: '🎤' }), s(3000 + random() * 1500, { move: 'sway', feeling: 'music' }), s(1100, { spin: true, feeling: 'music' }), s(2600 + random() * 1200, { move: 'sway', feeling: 'music' }), s(1400, { move: 'hop', feeling: '🌹', spark: true }), s(2200),
];
const refill = trip(124, 156, () => [s(1500, { face: 'north', feeling: '☕' }), s(1600, { face: 'north', move: 'hops' }), s(800, { carry: '☕', feeling: '😌' })], enjoy('☕'));
const pastry = trip(50, 150, () => [s(2200, { face: 'north', feeling: '😍' }), s(1300, { face: 'north', move: 'hops', feeling: '🍩' })], enjoy('🍩'));
const request = trip(56, 306, () => [s(1500, { face: 'north', feeling: '🎵' }), s(2600, { face: 'north', move: 'hops', feeling: '👏' })]);

// The first note is terrible. The second one stops the whole café.
const openMic = (): Scene => {
  const wince = (late: number, turned: Loose = {}) => at(3400 + late, [s(900, { move: 'shrink', feeling: '🙉' }), s(1500, { ...turned, feeling: '😬' }), s(5200 - late, { ...turned, move: 'sway', feeling: pick(Math.random, ['music', 'love', '🥹']) }), s(3000, { ...turned, look: 'stand', move: 'hops', feeling: '👏' })], turned);
  const south: Loose = { face: 'south' };
  return {
    name: 'open mic', dim: [900, 11_400, 0.52], glow: [[34, 272, 46], [82, 276, 40]],
    cast: {
      7: [s(900, { feeling: '🎤' }), s(1900, { move: 'shiver', feeling: '😳' }), s(600, { move: 'stretch' }), s(900, { move: 'startle', feeling: '💥', puff: true }), s(1500, { move: 'shrink', feeling: '😖' }), s(2600, { move: 'sway', feeling: 'music' }), s(900, { spin: true, feeling: 'music' }), s(1900, { move: 'sway', feeling: '✨' }), s(2800, { move: 'nod', feeling: '🥹', spark: true }), s(1500, { move: 'hops', feeling: '🌹' })],
      8: [s(2800, { feeling: '👍' }), s(600), s(900, { move: 'shrink', feeling: '🙉' }), s(1500, { feeling: '👉' }), s(5400, { move: 'giggle', feeling: '🎹' }), s(3000, { look: 'stand', move: 'hops', feeling: '👏' })],
      0: wince(180), 1: wince(120), 2: wince(260, south), 3: wince(300, south), 4: wince(160, south), 5: wince(220, south), 6: wince(60), 9: wince(420, { face: 'west' }), 10: wince(460),
    },
    things: [
      ...[[6000, 40, 262], [6700, 86, 266], [7400, 46, 258], [8200, 90, 262], [9000, 40, 262]].map(([ms, x, y], i): Thing => ({ emoji: i % 2 ? '🎵' : '🎶', at: [[ms!, x!, y!], [ms! + 1300, x! + 30, y! - 44], [ms! + 2600, x! + (i % 2 ? 46 : 12), y! - 104]] })),
      { emoji: '🌹', at: [[11_500, 100, 330], [11_900, 66, 268], [12_300, 36, 288], [13_600, 36, 288]] },
    ],
  };
};
// Two people at the table under the umbrella. Everyone sees the ring before the other one does.
const proposal = (): Scene => {
  const kneel: Point[] = [[146, 288], [146, 304], [132, 314]], rise: Point[] = [[194, 288], [194, 306], [156, 314]];
  const down = 2400 + lasts(walk(kneel, 34)), yes = down + 3900;
  const watch = (late: number, face: 'south' | 'east' | 'west') => at(down + late, [s(yes - down - late, { look: 'stand', face, feeling: pick(Math.random, ['👀', '🤞', '😮']) }), s(3600, { look: 'stand', face, move: 'hops', feeling: pick(Math.random, ['🎉', '👏', '🥳']), spark: true })]);
  return {
    name: 'proposal', glow: [[146, 296, 62]], dim: [down + 200, yes, 0.36],
    cast: {
      9: [s(1500, { move: 'shiver', feeling: '😰' }), s(900, { feeling: '💓' }), ...walk(kneel, 34), s(1500, { look: 'stand', face: 'east', move: 'shrink', carry: '💍' }), s(yes - down - 1500, { look: 'stand', face: 'east', move: 'shrink', carry: '💍', feeling: '🥺' }), s(700, { face: 'east', move: 'startle', feeling: '😭' }), s(2900, { face: 'east', move: 'sway', feeling: 'love' }), ...walk([...kneel].reverse(), 34)],
      10: [s(1500, { move: 'munch', food: 'salad' }), s(down - 1200, { feeling: '💬' }), s(700, { look: 'stand', move: 'startle', feeling: '😱' }), ...walk(rise, 40), s(Math.max(200, yes - down - 1000 - lasts(walk(rise, 40))), { face: 'west', move: 'shiver', feeling: '🥹' }), s(700, { face: 'west', move: 'hops', feeling: '💍', spark: true }), s(2900, { face: 'west', move: 'sway', feeling: 'love' }), ...walk([...rise].reverse(), 34)],
      11: at(down + 100, [s(yes - down, { look: 'phone', face: 'south', feeling: '🤳' }), s(3400, { move: 'hops', feeling: '😭', spark: true })]),
      1: watch(300, 'south'), 0: watch(500, 'south'), 2: watch(350, 'south'), 3: watch(250, 'south'), 4: watch(700, 'south'), 5: watch(600, 'south'), 7: watch(900, 'east'), 8: watch(1000, 'south'), 6: watch(1100, 'east'),
    },
    things: [132, 146, 158, 140, 152, 128].map((x, i): Thing => ({ emoji: i % 3 === 1 ? '💖' : '❤️', at: [[yes + 200 + i * 330, x, 286], [yes + 1200 + i * 330, x + (i % 2 ? 8 : -8), 246], [yes + 2300 + i * 330, x, 196]] })),
  };
};
// One photo under the arch, and a second later every phone in the café buzzes.
const viral = (): Scene => {
  const buzz = (late: number, last: string) => at(3300 + late, [s(520, { move: 'startle', feeling: '📳' }), s(1700, { look: 'phone', face: 'south' }), s(1700, { look: 'phone', face: 'south', move: 'giggle', feeling: '😂' }), s(1300, { move: 'hops', feeling: last }), s(1500, { feeling: '😊' })]);
  const likes = [[146, 276], [194, 276], [30, 182], [149, 108], [199, 108], [102, 164], [142, 170], [74, 98], [28, 98]];
  return {
    name: 'viral',
    cast: {
      11: [s(1300, { look: 'phone', face: 'south', feeling: '🤳' }), s(700, { spin: true }), s(700, { move: 'hop', feeling: '📸', spark: true }), s(1300, { look: 'phone', face: 'south', feeling: '📤' }), s(1500, { look: 'phone', face: 'south', feeling: '👀' }), s(900, { move: 'startle', feeling: '❤️' }), s(3000, { look: 'phone', face: 'south', move: 'giggle', feeling: '🔥' }), s(2200, { move: 'hops', feeling: '🤩', spark: true }), s(1700, { spin: true, feeling: '😎' })],
      9: buzz(0, '❤️'), 10: buzz(180, '🔥'), 6: buzz(700, '😍'), 2: buzz(1000, '❤️'), 3: buzz(1100, '👏'), 4: buzz(1400, '❤️'), 5: buzz(1250, '😍'), 1: buzz(1900, '👍'), 0: buzz(2100, '❤️'), 7: buzz(1700, '🔥'), 8: buzz(1600, '❤️'),
    },
    // Every like flies back to the one who posted it
    things: likes.map(([x, y], i): Thing => ({ emoji: '❤️', at: [[5600 + i * 260, x!, y!], [6100 + i * 260, (x! + 178) / 2, Math.min(y!, 300) - 26], [6900 + i * 260, 178, 326]] })),
  };
};

// The café on the park corner: a long counter with a line in front of it, a stage in the back room, a sofa by the
// books, and a terrace under umbrellas where the photos happen.
export const cafe: Place = {
  // On the pavement, not on the road
  exit: [22, 408], indoor: true, ground: '#EFE0C8', callers: ['🌹', '🧁', '🎈', '💌'],
  floors: [
    floor('terrain.grass.default', 0, 0, 216, 56), tiles('cafe', 0, 56, 216, 162), tiles('cafe', 0, 218, 118, 158), tiles('kitchen', 0, 88, 130, 34), tiles('oak', 0, 250, 118, 54),
    floor('terrain.path.stone', 118, 218, 98, 250), floor('terrain.path.stone', 0, 376, 216, 92), floor('terrain.road.asphalt', 0, 412, 216, 40),
  ],
  walls: [wall('kitchen', 88, 0, 130), wall('cafe', 88, 130, 86), wall('red', 250, 0, 88)],
  strips: [run('stone', 1.4, [0, 412], [216, 412]), run('stone', 1.4, [0, 452], [216, 452])],
  rugs: [inside('rug.red', 32, 214), inside('rug.runner', 104, 212)],
  pieces: [
    // The park behind it
    put('elm', 50, 54), put('prop.tree.oak', 160, 55), put('bush', 122, 56), put('bush', 196, 56), put('elm', 92, 57), put('bush', 14, 56),
    // The counter
    inside('fridge', 8, 100), inside('kitchen.shelf', 36, 84), inside('ice.menu', 100, 100), inside('coffee.machine', 54, 100),
    inside('ice.counter.left', 8, 134), inside('ice.display', 24, 134), inside('ice.display.blue', 40, 134), inside('ice.display.cream', 56, 134), inside('ice.counter.right', 71, 134), inside('desk.register', 90, 134), flip(inside('desk.checkout', 117, 144)),
    // By the window
    inside('curtain.red', 174, 85), inside('dining.table', 174, 132), inside('plant.tall', 208, 100), inside('picture.flower', 142, 80), inside('plant.big', 206, 184), inside('desk.notes', 184, 188),
    // The sofa and the books
    inside('case', 66, 178), inside('sofa.wide', 30, 200), inside('stool', 62, 204), lamp(6, 184),
    // The stage
    inside('speaker', 8, 276), inside('drums.red', 58, 272), inside('microphone', 44, 294), inside('keyboard', 82, 300), ...divider(118, 218, 354), ...divider(88, 218, 250),
    home('lights', 22, 234), home('lights', 56, 234), inside('stool', 24, 336), inside('chair.east', 10, 342), inside('chair.west', 38, 342), inside('stool', 70, 344),
    // The terrace
    put('sun', 170, 262), inside('table.check', 170, 296), put('planter', 200, 222), put('menu', 152, 224), put('topiary', 128, 226), put('topiary', 160, 226),
    inside('arch', 178, 350), put('roses', 206, 356), inside('studio.light', 146, 352), put('planter', 200, 376), put('planter', 168, 376),
    // The street
    put('citylight', 206, 408), put('mailbox', 52, 408), put('planter', 40, 376), put('benchlong', 170, 468),
  ],
  glass: [glass(162, 194, 54, 24), glass(118, 194, 16, 24), glass(0, 354, 70, 22), glass(102, 354, 18, 22)],
  food: [inside('coffee', 166, 116), inside('meal', 182, 114), inside('coffee', 62, 194), inside('pasta', 164, 280), inside('coffee', 178, 278), inside('donuts', 24, 328)],
  life: [live('coffee', 54, 86), live('balloonred', 160, 332), live('balloonblue', 198, 330), live('cat', 38, 366), live('candle', 174, 112)],
  traffic: [{ y: 446, cars: ['carred', 'car', 'carblue', 'ice'] }],
  seats: [
    sit(28, 112, behind, [[28, 112]], scoop, humming, wave),
    sit(74, 112, behind, [[74, 112]], barista(74, 54), dreamUp('🎨')),
    goes(sit(149, 121, { look: 'seat', face: 'east' }, [[149, 140]], show, gossip, enjoy('☕')), refill, pastry),
    goes(sit(199, 121, { look: 'seat', face: 'west' }, [[199, 140]], gossip, show, selfie), refill),
    sit(102, 176, across, [[102, 190]], queue, call),
    sit(142, 182, { look: 'stand', face: 'west' }, [[142, 190]], queue, scroll),
    goes(sit(30, 194, { look: 'phone', face: 'south', tuck: 7 }, [[30, 210]], scroll, muted, pages), pastry, request),
    sit(32, 290, { look: 'stand', face: 'south' }, [[32, 304]], sing, wave),
    sit(82, 288, behind, [[62, 290], [62, 306]], humming, busy('🎹', '🎶')),
    goes(sit(146, 288, { look: 'seat', face: 'east' }, [[146, 302]], enjoy('🥗'), show, gossip), refill),
    goes(sit(194, 288, { look: 'seat', face: 'west' }, [[194, 304]], show, enjoy('☕'), busy('😂', 'love')), refill),
    goes(sit(178, 352, { look: 'phone', face: 'south' }, [[178, 362]], selfie, golive, scroll), refill),
  ],
  ways: [
    [[50, 150], [84, 152], [86, 196], [104, 206]], [[30, 210], [104, 206], [124, 202], [146, 196], [148, 206], [148, 232], [130, 250], [130, 304], [146, 304], [194, 304]], [[124, 156], [124, 202]],
    [[149, 140], [174, 142], [199, 140]], [[174, 142], [168, 176], [146, 196]], [[104, 206], [104, 262], [103, 306], [56, 306], [32, 306]], [[103, 306], [88, 352], [86, 394], [0, 394]],
    [[130, 304], [130, 362], [178, 362]], [[130, 362], [130, 394], [216, 394]], [[86, 394], [130, 394]],
  ],
  rhythm: { stay: [22, 60], pace: 34, up: 3, strangers: [7, 14] },
  passers: [
    // In through the door, to the back of the line, and out again with a cup
    { way: [[230, 394], [130, 394], [130, 250], [148, 232], [148, 206], [124, 202], [124, 166]], stops: { 6: () => [s(2600, { face: 'north', feeling: '🤔' }), s(1500, { face: 'north', move: 'hops', feeling: '☕' }), s(1300, { carry: '☕', feeling: '😊' })] }, pace: 36 },
    { way: [[-14, 394], [86, 394], [88, 352], [76, 332]], stops: { 3: (random) => [s(5200 + random() * 3000, { face: 'north', move: 'sway', feeling: 'music' }), s(2000, { face: 'north', move: 'hops', feeling: '👏' })] }, pace: 34 },
    { way: [[-14, 398], [230, 398]], pace: 42 },
  ],
  scenes: [openMic, proposal, viral],
};
