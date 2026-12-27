import { gate, building, flow, goes, line, live, put, sit, spot, stoneFloor, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, enjoy, humming, juggle, lookAround, s, scroll, sell, sniff, wave } from './acts';
import { at, lasts, sees, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

const taste: Act = (random) => [
  s(1600), s(2200, { move: 'munch', feeling: '🍲' }), s(460, { move: 'startle', feeling: '🥵' }), s(1500, { spin: true, move: 'hops', feeling: '🔥' }), s(2600 + random() * 1500, { move: 'munch', feeling: '😋' }),
];
// One balloon too many: up it goes, until it pops.
const float = (x: number, y: number): Act => (random) => [
  s(1100, { move: 'hops', feeling: '🎈' }), s(2400, { move: 'sway', feeling: '🎈', to: spot(x, y - 10) }), s(2600 + random() * 1500, { move: 'sway', feeling: '😮', to: spot(x + 4, y - 14) }),
  s(420, { feeling: '💥', to: spot(x, y), rush: true }), s(1400, { move: 'flop', puff: true, feeling: '😵' }), s(900, { move: 'giggle', feeling: '😅' }),
];
const haggle: Act = (random) => [s(1700, { feeling: '🤨' }), s(1500, { move: 'munch', feeling: '🪙' }), s(1300, { move: 'shrink', feeling: '🥺' }), s(1700, { move: 'hops', feeling: pick(random, ['🤝', '🎉', '🛍️']), spark: true }), s(2600 + random() * 1500)];
const buys = (x: number, y: number, goods: string, then?: Act) => trip(x, y, () => [s(1700, { face: 'north', feeling: '👀' }), s(1300, { face: 'north', feeling: '🪙' }), s(1300, { face: 'north', move: 'hops', feeling: goods })], then ?? busy(goods, '😋'));
const fruit = buys(62, 126, '🍓', enjoy('🍎')), bread = buys(172, 122, '🥖', enjoy('🥪')), soup = buys(100, 210, '🍜'), sweets = buys(158, 210, '🍩', enjoy('🍩')), lemonade = buys(128, 312, '🍋'), song = trip(52, 226, () => [s(2600, { face: 'west', move: 'sway', feeling: 'music' }), s(1300, { face: 'west', move: 'hops', feeling: '🪙' })]);

// The way through the market, from the bakery down to the way out
const lane: Point[] = [[232, 130], [150, 128], [62, 132], [34, 170], [58, 214], [130, 218], [174, 238], [182, 286], [146, 322], [60, 328]];
// One orange rolls. The others think that's a good idea.
const oranges = (): Scene => {
  const down: Point[] = [[56, 112], [60, 130], [36, 168], [58, 214], [130, 218], [174, 238], [180, 288], [164, 330]];
  const roll = walk(down, 70), start = 1700, there = start + lasts(roll);
  const tries = (when: number, face: 'north' | 'south' | 'east' | 'west', miss: Step['feeling']) => at(when - 500, [s(500, { look: 'stand', face, feeling: '👀' }), s(420, { look: 'stand', face, move: 'hop' }), s(900, { look: 'stand', face, move: 'flop', feeling: miss }), s(1500, { look: 'stand', face, move: 'giggle', feeling: '😂' })]);
  return {
    name: 'oranges',
    cast: {
      0: [s(1100, { move: 'giggle', feeling: '🍊' }), s(600, { face: 'east', move: 'startle', feeling: '😱' }), ...walk([[28, 118], [40, 130], ...down.slice(2, 6), [180, 288], [184, 334]], 62), s(1700, { face: 'west', move: 'shrink', feeling: '😮‍💨' }), s(1700, { face: 'west', move: 'hops', feeling: '🤝' }), ...walk([[184, 334], [180, 288], ...down.slice(2, 6).reverse(), [40, 130], [28, 118]], 56, { carry: '🍊' })],
      1: tries(2300, 'west', '😵'), 4: tries(4600, 'south', '🍊'), 5: tries(5200, 'south', '😵'), 6: tries(6200, 'south', '🤷'), 7: sees(4800, 'north', '🍊', '😂', { look: 'seat', face: 'east' }), 8: sees(5300, 'north', '👀', '🤣', { look: 'seat', face: 'west' }), 9: tries(7300, 'east', '😵'),
      11: [s(there - 1900, { move: 'giggle' }), s(1300, { look: 'stand', face: 'north', feeling: '👀' }), s(600, { look: 'stand', face: 'north', carry: '🧺' }), s(3200, { look: 'stand', face: 'north', move: 'hops', carry: '🧺', spark: true }), s(1700, { look: 'stand', face: 'east', move: 'hops', feeling: '🏆' })], 10: at(there - 1500, [s(1500, { face: 'east', feeling: '👀' }), s(3600, { face: 'east', move: 'hops', feeling: '👏' })]), 2: sees(2600, 'west', '👀', '😂'), 3: sees(2900, 'west', '😮', '😆'),
    },
    things: [0, 1, 2, 3, 4, 5].map((k): Thing => { let ms = start + k * 260; return { emoji: '🍊', at: [[1000, 52 + k * 4, 88], ...down.map(([x, y], i): [number, number, number] => { ms = i ? ms + roll[i - 1]!.ms : ms; return [ms, x + ((k * 5) % 13) - 6, y + ((k * 7) % 11) - 4]; }), [there + k * 260 + 500, 174, 336]] }; }),
  };
};
// "Last one!" Two words, and the whole market can run.
const lastLoaf = (): Scene => {
  const call = 1500, open = 9800;
  const queue = (way: Point[], late: number, sign: string): Step[] => {
    const there = walk(way, 104, { rush: false });
    return [...until(open, at(call + 500 + late, [s(500, { look: 'stand', move: 'startle', feeling: '🥖' }), ...there, s(1100, { look: 'stand', face: 'north', move: 'hops', feeling: '✋' })]), { look: 'stand', face: 'north', move: 'shrink', feeling: '😭' }), s(1500, { look: 'stand', face: 'north', move: 'startle', feeling: '😮' }), s(1700, { look: 'stand', move: 'hops', feeling: sign, spark: true }), ...walk([...way].reverse(), 52, { carry: '🥖' }), s(2200, { move: 'munch', feeling: '😋' })];
  };
  return {
    name: 'last loaf',
    cast: {
      3: [s(call, { move: 'sway' }), s(2400, { move: 'hops', feeling: '📣' }), s(2600, { face: 'west', move: 'nod', feeling: '🤝' }), s(1900, { feeling: '😬' }), s(open - 8400, { face: 'north', move: 'dig', feeling: '👨‍🍳' }), s(2600, { look: 'stand', move: 'hops', feeling: '🥖', spark: true }), s(2000, { move: 'nod', feeling: '😮‍💨' })],
      2: [s(call + 900, { feeling: '🤔' }), s(900, { move: 'hop', feeling: '🪙' }), s(2400, { face: 'south', move: 'hops', feeling: '🏆', spark: true }), s(open - 5700, { face: 'south', move: 'munch', feeling: '🥖' }), s(2600, { face: 'south', move: 'giggle', feeling: '😇' })],
      1: queue([[98, 126], [128, 134]], 0, '🥖'), 5: queue([[128, 202], [128, 214], [58, 210], [36, 170], [62, 134], [104, 136]], 200, '🥖'), 7: queue([[36, 274], [20, 250], [30, 206], [34, 168], [58, 142], [82, 140]], 100, '🥖'),
      0: at(call + 800, [s(2600, { face: 'east', feeling: '👀' }), s(4200, { face: 'east', move: 'giggle', feeling: '😂' })]), 4: sees(3600, 'west', '👀', '😆'), 6: sees(3000, 'north', '👂', '🤷'), 8: sees(2700, 'west', '👀', '🏃', { look: 'seat', face: 'west' }),
    },
    things: [{ emoji: '🥖', at: [[call, 194, 78], [call + 2600, 194, 78], [call + 3300, 160, 96]] }],
  };
};
// A fish leaves the market without paying. Everyone saw it, and everyone saw it go somewhere else.
const thief = (): Scene => {
  const run: Point[] = [[104, 196], [104, 216], [58, 212], [34, 172], [58, 134], [122, 130], [60, 134], [34, 172], [30, 214], [16, 236]];
  const cat = walk(run, 78), start = 1900, home = start + lasts(cat), from = 2900, chase = walk([[70, 198], [66, 210], [58, 212], [34, 172], [58, 134], [122, 132]], 70), back = walk([[122, 132], [58, 134], [34, 172], [34, 214]], 54);
  const wrong = (late: number, face: 'west' | 'east' | 'north' | 'south') => at(from + late, [s(3200, { look: 'stand', face, move: 'hops', feeling: face === 'west' ? '👈' : face === 'east' ? '👉' : '👆' }), s(1500, { look: 'stand', move: 'giggle', feeling: '🤷' })]);
  const aww = (late: number, face: 'west' | 'north' | 'south') => at(home + 600 + late, [s(900, { look: 'stand', face, feeling: '😮' }), s(3600, { look: 'stand', face, move: 'sway', feeling: '🥹' })]);
  return {
    name: 'thief',
    cast: {
      4: [s(1300, { move: 'munch' }), s(900, { feeling: '🐟' }), s(700, { face: 'east', move: 'startle', feeling: '😱' }), ...chase, s(900, { face: 'west', feeling: '😤' }), s(900, { face: 'east', feeling: '❓' }), ...back, s(1300, { look: 'stand', face: 'west', move: 'startle', feeling: '😮' }), s(2600, { look: 'stand', face: 'west', move: 'shrink', feeling: '🥹' }), s(1900, { look: 'stand', face: 'west', move: 'nod', feeling: '🥛' }), ...walk([[34, 214], [58, 212], [66, 210], [70, 198]], 40)],
      5: wrong(300, 'east'), 1: wrong(1500, 'east'), 0: [...wrong(2100, 'west'), ...aww(-2600, 'south')], 2: wrong(2600, 'west'), 3: wrong(3000, 'north'), 6: wrong(500, 'south'), 7: aww(0, 'north'), 8: aww(300, 'west'), 9: aww(700, 'west'), 10: aww(900, 'north'),
    },
    things: [
      ...['🐈', '🐟'].map((emoji, k): Thing => { let ms = start; return { emoji, at: [[1000, 108 + k * 3, 188 - k * 4], ...run.map(([x, y], i): [number, number, number] => { ms = i ? ms + cat[i - 1]!.ms : ms; return [ms, x + k * 6, y - 5 - k * 3]; }), [home + 7400, 16 + k * 8, 236]] }; }),
      ...[0, 1, 2].map((k): Thing => ({ emoji: '🐱', at: [[home - 200 + k * 200, 2 + k * 3, 244 + k * 3], [home + 400 + k * 200, 8 + k * 11, 246 + (k % 2) * 4], [home + 7200, 8 + k * 11, 246 + (k % 2) * 4]] })), { emoji: '💗', at: [[home + 1500, 18, 226], [home + 3400, 22, 196]] },
    ],
  };
};

// The lane through the market winds from the bakery to the way out. Sellers lean on their carts on both sides, and
// everyone who is hungry ends up at the long table in the bend.
export const market: Place = {
  ground: '#EBD3A7', path: '#FFF0CD', callers: ['🥖', '🍎', '🌹', '🧀'],
  floors: [stoneFloor],
  strips: [...gate(62), flow('path', 32, ...lane, [-16, 332]), flow('path', 28, [66, 326], [72, 380], [70, 480])],
  pieces: [
    building('foodshop', 46, 90), building('bread', 176, 94), put('elm', 116, 68), put('oakwide', 114, 88),
    // Fruit first
    put('fruit', 62, 112), put('boxes', 6, 122), put('rosepot', 108, 104), put('menu', 142, 108), put('goods', 214, 112),
    // In the bend: something warm, something sweet
    put('soup', 100, 192), put('sweets', 158, 192), put('candy', 214, 176), put('citylight', 62, 176), put('barrel', 78, 172), put('planter', 126, 164), put('pot', 188, 170),
    // The long table
    put('table', 60, 288), put('lemonade', 130, 300), put('blooms', 212, 282), put('citylight', 6, 300), put('pear', 4, 288), put('redflowers', 106, 296),
    // On the way out
    put('flowercart', 20, 372), put('marigolds', 24, 392), put('berrycart', 141, 380), put('vegcart', 196, 380), put('boxes', 102, 382),
    ...line('elm', 450, [118, 170, 212]), ...line('oakwide', 474, [140, 196]),
  ],
  life: [live('guitar', 20, 222), live('balloonred', 192, 172), live('balloonblue', 198, 168), live('pigeon', 152, 252), live('pigeon', 88, 326), live('cat', 118, 324)],
  seats: [
    sit(28, 118, stand, [[42, 130]], sell('🍎'), sell('🍊'), wave),
    goes(sit(98, 126, { look: 'stand', face: 'west' }, [[98, 132]], haggle, lookAround, enjoy('🍐')), sweets, lemonade),
    goes(sit(150, 122, across, [[150, 128]], haggle, busy('🥐', '🤤')), fruit, song),
    sit(192, 118, stand, [[192, 128]], sell('🥖'), sell('🥐'), call),
    sit(70, 198, stand, [[66, 212]], sell('🍜'), taste, humming),
    goes(sit(128, 202, across, [[128, 214]], taste, haggle), bread, fruit),
    sit(188, 200, stand, [[176, 226]], float(188, 200), sell('🎈'), sell('🍩')),
    goes(sit(36, 274, { look: 'seat', face: 'east' }, [[20, 250], [28, 206]], enjoy('🍔'), busy('😂', '💬')), song, soup),
    goes(sit(84, 274, { look: 'seat', face: 'west' }, [[94, 256], [96, 222]], enjoy('🍟'), busy('🐱', 'love')), sweets, bread),
    sit(154, 288, stand, [[172, 292]], sell('🍋'), wave, scroll),
    goes(sit(112, 366, stand, [[78, 352]], juggle, wave), lemonade, soup),
    sit(168, 356, stand, [[160, 334], [152, 320]], sell('🥬'), sell('🍓'), sniff),
  ],
  ways: [
    [...lane.map(([x, y]): Point => [x, y]), [-16, 332]], [[66, 327], [72, 380], [70, 480]], [[62, 126], [62, 132]], [[172, 122], [172, 128]], [[52, 226], [58, 214]], [[128, 312], [128, 323]],
  ],
  rhythm: { stay: [16, 42], pace: 42, up: 4, strangers: [2.5, 6] },
  passers: [
    { way: [...lane, [72, 380], [70, 480]], stops: { 5: () => [s(1700, { face: 'north', feeling: '👀' }), s(1300, { face: 'north', feeling: '😋' })] }, pace: 42 },
    { way: [[70, 480], [72, 380], ...[...lane].reverse()], stops: { 8: () => [s(1500, { face: 'west', feeling: 'music' })] }, pace: 38 },
    { way: [[-16, 332], [60, 328], [146, 322], [182, 286], [174, 238], [130, 218], [58, 214], [34, 170], [62, 132], [150, 128], [232, 130]], stops: { 5: () => [s(1700, { face: 'north', feeling: '🍩' })], 9: () => [s(1500, { face: 'north', feeling: '🥖' })] }, pace: 46 },
  ],
  scenes: [oranges, lastLoaf, thief],
};
