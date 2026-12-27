import { gate, building, flow, goes, line, live, meadowFloor, put, round, sit, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { breathe, busy, humming, nap, pages, peekaboo, s, stars, wave, wish } from './acts';
import { at, claps, lasts, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

// One candle after the other, and a wish at the last.
const light: Act = (random) => [
  s(1700, { face: 'west', feeling: '🕯️' }), s(700, { face: 'west', move: 'nod' }), s(1700, { face: 'east', feeling: '🕯️' }), s(700, { face: 'east', move: 'nod' }), s(2200 + random() * 1500, { feeling: pick(random, ['😌', '✨', 'love']) }),
];
// The ghost is friendly. It takes a moment to notice.
const haunt: Act = (random) => [
  s(1800, { face: 'west' }), s(1500, { face: 'east', feeling: 'what' }), s(460, { face: 'east', move: 'startle', feeling: '👻' }), s(1500, { face: 'west', move: 'shrink', feeling: '🙈' }), s(1400, { face: 'east' }), s(1500, { face: 'east', feeling: '👋', move: 'hop' }), s(1700, { face: 'east', move: 'giggle', feeling: pick(random, ['love', '😊', '🤝']) }),
];
// Left, right, left, and the same bush again.
const lost: Act = (random) => [s(1500, { face: 'west', feeling: '🤔' }), s(1300, { face: 'east' }), s(1300, { face: 'north', feeling: '❓' }), s(1900, { move: 'shrink', feeling: '🌿' }), s(1300, { move: 'hops', feeling: pick(random, ['👋', '📣', '🧭']) }), s(2600 + random() * 1500, { move: 'sway', feeling: 'music' })];
const coin = trip(140, 254, wish);
const flowers = trip(44, 246, () => [s(1700, { face: 'west', feeling: '🌹' }), s(1900, { face: 'west', move: 'nod', feeling: '🙏' })]);
const frogs = trip(150, 372, () => [s(2400, { face: 'east', feeling: '🐸' }), s(1500, { face: 'east', move: 'giggle', feeling: '👑' })]);
const door = trip(98, 118, () => [s(1700, { face: 'north', feeling: '✊' }), s(1300, { face: 'north', move: 'startle', feeling: '🦇' }), s(1300, { move: 'giggle', feeling: '😅' })]);

const candles: Point[] = [[42, 108], [80, 106], [118, 106], [178, 112], [78, 152], [104, 178], [84, 244], [196, 266], [122, 316], [172, 306]];
// One flame walks through the whole garden, from hand to hand, until even the pond is lit.
const vigil = (): Scene => {
  const order = [1, 0, 2, 3, 5, 4, 7, 6, 10, 8, 11, 9], gap = 850, start = 2200, all = start + order.length * gap;
  return {
    name: 'vigil', dim: [600, all + 5200, 0.56], glow: candles.map(([x, y]): [number, number, number] => [x, y - 6, 19]),
    cast: Object.fromEntries(order.map((seat, i) => { const mine = start + i * gap; return [seat, [s(mine - 500, { feeling: undefined }), s(500, { look: 'stand', feeling: '👀' }), s(900, { look: 'stand', move: 'nod', feeling: '🕯️', spark: true }), s(all - mine - 900 + 300, { look: 'stand', move: 'sway', carry: '🕯️' }), s(2600, { look: 'stand', face: 'north', carry: '🕯️', feeling: '🌙' }), s(1900, { look: 'stand', move: 'sway', feeling: 'love', carry: '🕯️' })] as Step[]]; })),
    things: [...[0, 1, 2, 3, 4, 5].map((i): Thing => ({ emoji: '✨', at: [[all + i * 260, 30 + i * 32, 320 - (i % 3) * 60], [all + 2400 + i * 260, 36 + i * 30, 200 - (i % 3) * 50], [all + 4600 + i * 160, 40 + i * 28, 90 - (i % 3) * 30]] }))],
  };
};
// At midnight the ghosts look for partners. They lead.
const waltz = (): Scene => {
  const centre: Point = [140, 232], round_ = (from: number, count: number): Point[] => Array.from({ length: count + 1 }, (_, i) => { const turn = ((from + (i / 12) * 360) * Math.PI) / 180; return [centre[0] + 62 * Math.cos(turn), centre[1] - 6 + 40 * Math.sin(turn)]; });
  const start = 3000, steps = 14;
  const dance = (seat: Point, from: number, late: number): [Step[], Point[], number] => {
    const ring = round_(from, steps), join = walk([seat, ring[0]!], 48), go = start + late;
    return [[s(1100 + late, {}), s(700, { look: 'stand', move: 'startle', feeling: '👻' }), s(700, { look: 'stand', move: 'nod', feeling: '🤝' }), ...join, s(Math.max(120, go - late - 2500 - lasts(join) + late)), ...walk(ring, 46).map((step, i): Step => ({ ...step, spin: i % 3 === 2, feeling: i % 4 ? undefined : 'music' })), s(1300, { look: 'stand', move: 'nod', feeling: '🙇' }), ...walk([ring[ring.length - 1]!, seat], 44), s(1700, { feeling: '🥰' })], ring, 2500 + late + lasts(join) + Math.max(120, go - late - 2500 - lasts(join) + late)];
  };
  const pairs = [dance([74, 212], 180, 0), dance([204, 226], 0, 200), dance([150, 296], 90, 350)] as const;
  const ghost = ([, ring, go]: (typeof pairs)[number], x: number, y: number): Thing => { const legs = walk(ring, 46); let ms = go; return { emoji: '👻', at: [[500, x, y - 60], [1500, x + 12, y - 8], [go, ring[0]![0] + 13, ring[0]![1] - 8], ...ring.slice(1).map(([a, b], i): [number, number, number] => { ms += legs[i]!.ms; return [ms, a + 13 * Math.cos(i), b - 8 + 5 * Math.sin(i)]; }), [ms + 2600, x, y - 90]] }; };
  return {
    name: 'waltz', dim: [400, 17_000, 0.4], glow: [[140, 226, 74]],
    cast: { 5: pairs[0][0], 7: pairs[1][0], 6: pairs[2][0], 2: at(900, [s(1300, { feeling: '🎻' }), s(13_400, { move: 'sway', feeling: 'music' }), s(1700, { move: 'nod', feeling: '🙇' })]), 1: at(2400, [s(11_000, { move: 'sway' }), s(3000, { move: 'hops', feeling: '👏' })]), 3: at(1900, [s(1300, { feeling: '😮' }), s(11_000, { move: 'sway', feeling: 'love' }), s(2400, { move: 'hops', feeling: '👏' })]), 0: claps(15_000), 10: at(2200, [s(11_600, { look: 'stand', move: 'sway' }), s(2600, { look: 'stand', move: 'hops', feeling: '👏' })]), 11: at(2600, [s(1700, { feeling: '🐸' }), s(9600, { move: 'sway', feeling: 'music' })]) },
    things: [ghost(pairs[0], 74, 212), ghost(pairs[1], 196, 226), ghost(pairs[2], 150, 296)],
  };
};
// The hedge maze has two turns. That's enough.
const maze = (): Scene => {
  const wander: Point[] = [[52, 306], [92, 306], [98, 286], [92, 306], [30, 306], [12, 316], [30, 306], [92, 306]], find = 9800;
  const out: Point[] = [[92, 306], [104, 292], [108, 256], [108, 292], [92, 306], [52, 306]];
  const points = (when: number, face: 'west' | 'east' | 'north' | 'south') => at(when, [s(2300, { look: 'stand', face: 'south', move: 'hops', feeling: face === 'west' ? '👈' : face === 'east' ? '👉' : '👆' }), s(1500, { look: 'stand', face: 'south', feeling: '🤔' })]);
  return {
    name: 'maze',
    cast: {
      8: [s(1200, { feeling: '🧭' }), ...until(find, [...walk(wander, 34).map((step, i): Step => ({ ...step, feeling: i % 2 ? '❓' : undefined }))], { look: 'stand', move: 'shrink', feeling: '😭' }), s(900, { look: 'stand', face: 'north', move: 'startle', feeling: '👻' }), s(1100, { look: 'stand', face: 'north', feeling: '🥺' }), ...walk(out.slice(0, 3), 34), s(2200, { look: 'stand', move: 'hops', feeling: '🎉', spark: true }), ...walk(out.slice(2), 40), s(1300, { move: 'giggle', feeling: '😌' })],
      4: points(2400, 'east'), 5: points(3300, 'west'), 6: points(4300, 'east'), 9: points(5200, 'north'), 7: points(6000, 'west'), 10: at(3600, [s(1200, { feeling: '👂' }), s(2600, { move: 'giggle', feeling: '😂' })]), 11: at(6800, [s(2600, { face: 'west', move: 'hops', feeling: '📣' })]), 2: claps(find + 4600),
    },
    things: [{ emoji: '👻', at: [[find - 1900, 60, 250], [find, 92, 270], [find + 2000, 96, 268], [find + 3200, 108, 236], [find + 5600, 108, 228], [find + 7600, 100, 170]] }],
  };
};

const hedge = (y: number, xs: number[]) => line('hedgegreen', y, xs);
// An old house that forgot how old it is. In front of it the moon fountain, a stone angel and a small maze, all of it
// lit by candles that nobody remembers buying.
export const sanctuary: Place = {
  ground: '#444560', path: '#9B97BD', callers: ['🕯️', '🌙', '💌', '🦇'],
  floors: [{ ...meadowFloor, soft: 0.16 }],
  strips: [
    ...gate(107), flow('path', 13, [98, 92], [98, 130], [92, 164], [98, 196], [90, 226], [104, 262], [110, 300], [118, 340], [108, 400], [106, 480]), flow('path', 9, [98, 130], [150, 138], [232, 136]), flow('path', 9, [96, 132], [40, 134], [-10, 140]), round('stone', 140, 222, 68, 44), round('water', 190, 356, 38, 17),
  ],
  pieces: [
    building('sanctuary', 92, 96), ...line('pine', 92, [204, 220]), put('spruce', 178, 90), ...line('topiary', 116, [78, 118]), put('mushbrown', 14, 132), put('morels', 170, 156), put('lanternpost', 210, 136),
    // Angel and moon fountain
    put('stoneangel', 28, 222), put('violets', 12, 246), put('bluebells', 58, 180), put('spruce', 210, 186), put('spruce', 6, 178), put('prop.bench.wood', 200, 296), put('orchid', 160, 280), put('violets', 176, 160),
    // The maze
    ...hedge(272, [4, 36, 68]), ...hedge(326, [44, 76, 96]), ...hedge(380, [8, 40]), put('topiary', 90, 280), put('topiary', 2, 344), put('mosslog', 24, 342), put('mushtall', 58, 372),
    // The pond
    put('pads', 180, 360), put('lilies', 198, 358), put('reed', 216, 368), put('reed', 164, 344), put('granite', 150, 340), put('bluebells', 196, 392), ...line('pine', 438, [58, 88]), ...line('pine', 442, [134, 172, 210]), ...line('spruce', 466, [72, 152, 190]),
  ],
  life: [live('moonfountain', 140, 246), ...candles.map(([x, y]) => live('candle', x, y)), live('candelabra', 92, 212), live('candelabra', 190, 206), live('ghost', 22, 318), live('cat', 168, 134), live('frog', 178, 366), live('butterflyblue', 60, 236), live('violin', 148, 128)],
  seats: [
    goes(sit(60, 122, stand, [[60, 132]], light, wave), flowers),
    goes(sit(98, 118, stand, [[98, 130]], light, haunt, humming), coin),
    goes(sit(150, 130, stand, [[150, 138]], humming, haunt), coin),
    goes(sit(196, 130, { look: 'read', face: 'south' }, [[196, 138]], pages, haunt), door),
    goes(sit(28, 240, across, [[44, 246], [74, 238]], breathe, busy('🌹', '🙏')), coin),
    goes(sit(74, 212, { look: 'stand', face: 'east' }, [[90, 224]], wish, light, humming), door),
    goes(sit(150, 296, across, [[114, 300]], stars, wish, peekaboo), frogs),
    goes(sit(204, 226, { look: 'stand', face: 'west' }, [[196, 250], [156, 262], [108, 268]], wish, stars), frogs),
    goes(sit(52, 306, stand, [[92, 304]], lost, peekaboo), coin),
    goes(sit(82, 362, stand, [[112, 360]], haunt, peekaboo, lost), flowers),
    goes(sit(200, 290, { look: 'phone', face: 'south', tuck: 6 }, [[186, 306], [116, 316]], stars, pages, nap), coin),
    goes(sit(148, 362, { look: 'sit', face: 'east' }, [[118, 348]], busy('🐸', '🌙'), wish, breathe), door),
  ],
  ways: [
    [[98, 118], [98, 130], [92, 164], [98, 196], [90, 226], [104, 262], [110, 300], [118, 340], [108, 400], [106, 480]], [[98, 130], [150, 138], [232, 136]], [[98, 130], [60, 132], [-16, 140]], [[44, 246], [74, 238], [90, 226]], [[104, 262], [140, 258], [140, 254]], [[118, 340], [130, 368], [150, 372]], [[92, 304], [110, 296]],
  ],
  rhythm: { stay: [30, 72], pace: 26, up: 2, strangers: [22, 44] },
  passers: [
    { way: [[232, 136], [150, 138], [98, 130], [92, 164], [98, 196], [90, 226], [104, 262], [110, 300], [118, 340], [108, 400], [106, 480]], stops: { 5: () => [s(2200, { face: 'east', feeling: '🌙' })] }, pace: 26 },
    { way: [[-16, 140], [60, 132], [98, 130], [150, 138], [232, 136]], stops: { 2: () => [s(1700, { face: 'north', feeling: '🦇' }), s(900, { move: 'shiver' })] }, pace: 30 },
  ],
  scenes: [vigil, waltz, maze],
};
