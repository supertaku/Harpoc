import { gate, building, flow, goes, inside, line, live, meadowFloor, put, round, sit, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, clouds, dance, dig, enjoy, humming, nap, pages, peekaboo, s, sniff, wave } from './acts';
import { at, drift, until, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };

const leap: Act = (random) => [
  s(1600, { feeling: '🐸' }), ...times(3, (i): Step[] => [s(340, { move: 'hop' }), s(900, { feeling: i === 1 ? '🐸' : undefined })]), s(1400, { look: 'stand', face: 'south', move: 'giggle', feeling: pick(random, ['😆', '👑', '💋']) }),
];
const spell: Act = (random) => [s(1700, { feeling: '🧚' }), s(1100, { spin: true, feeling: '✨', spark: true }), s(2400, { move: 'sway', feeling: 'music' }), s(620, { move: 'startle', puff: true, feeling: '💥' }), s(1500, { move: 'giggle', feeling: pick(random, ['🐸', '🦄', '🌈']) })];
// The clock at this party has only ever shown one hour.
const tea: Act = (random) => [s(3000 + random() * 1800, { move: 'munch', food: 'coffee' }), s(1200, { feeling: '⏰' }), s(1500, { move: 'giggle', feeling: pick(random, ['🐇', '🎩', '😂']) }), s(3000 + random() * 1500, { move: 'munch', feeling: '🍰' })];
const ring: Point[] = Array.from({ length: 18 }, (_, i) => [52 + 44 * Math.cos((i / 9) * Math.PI), 326 + 32 * Math.sin((i / 9) * Math.PI)]);
const pond = trip(148, 286, () => [s(2400, { face: 'east', feeling: '🐸' }), s(1500, { face: 'east', move: 'giggle', feeling: '💋' })]);
const door = trip(58, 138, () => [s(1500, { face: 'west', feeling: '✊' }), s(1500, { face: 'west', move: 'hops', feeling: '👋' }), s(1300, { feeling: '🍪' })], enjoy('🍪'));
const cake = trip(108, 252, () => [s(1700, { face: 'north', feeling: '😋' }), s(1300, { face: 'north', move: 'hops', feeling: '🍰' })], enjoy('🍰'));
const wood = trip(130, 356, dig('🍄', '🐛', '🐞'), sniff);

// "Change places!" Everyone moves up one chair, four times, until they are back where they started.
const change = (): Scene => {
  // Four chairs, and the way around the table between them
  const turns: Point[][] = [[[92, 186], [126, 186]], [[126, 186], [150, 188], [156, 214]], [[156, 214], [152, 248], [66, 248], [62, 214]], [[62, 214], [68, 188], [92, 186]]];
  const sitting = (i: number, step: Omit<Step, 'ms'>, ms: number): Step => (i < 2 ? s(ms, { look: 'stand', face: 'south', tuck: 5, ...step }) : s(ms, { look: 'seat', face: i === 2 ? 'west' : 'east', ...step }));
  const guest = (first: number): Step[] => [sitting(first, { move: 'munch' }, 1200), ...times(4, (k): Step[] => {
    const from = (first + k) % 4, to = (from + 1) % 4, long = turns[from]!.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - turns[from]![i]![0], y - turns[from]![i]![1]), 0);
    return [sitting(from, { move: 'startle', feeling: '📣' }, 700), ...walk(turns[from]!, long / 2.1), sitting(to, { move: 'giggle', feeling: ['😆', '🍰', '🫖', '😵‍💫'][(first + k) % 4]! }, 900), sitting(to, { move: 'munch', food: 'coffee' }, 1200)];
  }), sitting(first, { move: 'hops', feeling: '🎩', spark: true }, 1800)];
  return {
    name: 'change places', cast: { 3: guest(0), 4: guest(1), 6: guest(2), 5: guest(3), 2: at(1500, [s(2200, { feeling: '👀' }), s(1500, { feeling: 'what' }), s(9000, { move: 'giggle', feeling: '😂' }), s(2000, { spin: true, feeling: '😵‍💫' })]), 0: at(2600, [s(9000, { look: 'stand', face: 'east', move: 'giggle', feeling: '😆' }), s(2600, { move: 'hops', feeling: '👏' })]) },
    things: [0, 1, 2, 3].map((k): Thing => ({ emoji: '📣', at: [[1100 + k * 4900, 108, 176], [1700 + k * 4900, 108, 158], [2700 + k * 4900, 108, 152]] })),
  };
};
// When it gets dark the wood lights its own lamps.
const glowworms = (random: () => number): Scene => {
  const lights: Point[] = [[30, 210], [82, 150], [150, 150], [196, 200], [110, 280], [40, 290], [170, 310], [90, 340], [200, 260], [60, 250], [130, 220], [20, 350], [180, 170], [110, 130]];
  const wonders = (late: number, sign: string): Step[] => at(1900 + late, [s(900, { look: 'stand', feeling: '😮' }), s(2200, { look: 'stand', spin: true, feeling: '✨' }), s(4600, { move: 'sway', feeling: sign }), s(1700, { move: 'hop', feeling: 'love', spark: true })]);
  return {
    name: 'glowworms', dim: [700, 12_400, 0.62], glow: [[52, 320, 44], [108, 216, 46], [32, 120, 26], [186, 352, 26], [186, 286, 24]],
    cast: Object.fromEntries(['🧚', '✨', '🌙', 'music', '🫖', '✨', '🌟', '🧚', '🧚', '🐸', '✨', '🌙'].map((sign, i) => [i, i === 7 || i === 8 ? [...at(1500, dance(i)(random)), s(2000, { move: 'hops', feeling: '🧚', spark: true })] : wonders(i * 140, sign)])),
    things: [...lights.map(([x, y], i): Thing => ({ emoji: i % 4 === 3 ? '🧚' : '✨', at: Array.from({ length: 8 }, (_, k): [number, number, number] => [1200 + i * 160 + k * 1250, x + 12 * Math.sin(k * 1.7 + i), y + 10 * Math.cos(k * 1.3 + i * 2) - k * 2]) }))],
  };
};
// One frog starts. By the third round the whole wood croaks in canon.
const choir = (): Scene => {
  const croak = (first: number, count: number, face?: 'east' | 'south' | 'north' | 'west'): Step[] => [...at(first, times(count, (i): Step[] => [s(340, { ...(face ? { face } : {}), move: 'hop', feeling: '🐸' }), s(860, { ...(face ? { face } : {}), move: i % 2 ? 'giggle' : 'shrink', feeling: i % 2 ? 'music' : '🐸' })]), { move: 'munch' }), s(1500, { move: 'nod', feeling: '🙇' }), s(1300, { move: 'giggle', feeling: '😂' })];
  const end = 12_400;
  return {
    name: 'frog choir',
    cast: {
      9: [s(1300, { feeling: '🎼' }), s(1200, { look: 'stand', face: 'east', move: 'hops', feeling: '👆' }), ...times(8, (i): Step[] => [s(600, { look: 'stand', face: i % 2 ? 'west' : 'south', move: 'left' }), s(600, { look: 'stand', face: i % 2 ? 'south' : 'west', move: 'right', feeling: '🐸' })]), s(1500, { look: 'stand', move: 'hop', feeling: '👑', spark: true }), s(1700, { look: 'stand', move: 'nod', feeling: '🙇' })],
      8: croak(2600, 7), 7: croak(3800, 6), 10: croak(3800, 6), 11: croak(5000, 5), 6: croak(5000, 5, 'south'), 5: croak(6200, 4, 'south'), 3: croak(6200, 4), 4: croak(6800, 4), 2: croak(7400, 3), 1: croak(7400, 3), 0: [...until(end, at(4000, [s(1500, { look: 'stand', feeling: '🙉' }), s(3000, { feeling: '😑' })], { look: 'read' }), { move: 'sway' }), s(500, { look: 'stand', move: 'hop', feeling: '🐸' }), s(1500, { move: 'shrink', feeling: '😳' })],
    },
    things: drift(['🎵', '🐸', '🎶'], [[176, 250], [150, 258], [60, 280], [100, 172], [40, 290], [130, 172], [180, 296], [120, 100]], 2600, 1200, 70),
  };
};

// A village nobody finds twice: a house under a red cap, another one up in the tree, one tea party that never ends, a fairy ring and a pond
// full of princes.
export const mushrooms: Place = {
  ground: '#B8DCB6', path: '#FDE2ED', callers: ['🍄', '💌', '🫖', '✨'],
  floors: [meadowFloor],
  strips: [
    ...gate(108), flow('path', 11, [104, 480], [112, 420], [118, 350], [112, 300], [112, 264], [46, 236], [40, 170], [72, 148], [130, 150], [232, 158]), flow('path', 8, [118, 330], [150, 356], [232, 366]), round('grass', 52, 326, 50, 38), round('path', 108, 218, 62, 42), round('water', 188, 286, 36, 24),
  ],
  pieces: [
    put('oakwide', 20, 50), put('elm', 72, 48), put('chestnut', 108, 56), put('oakwide', 206, 52), building('mushroom', 26, 128), building('treehouse', 148, 126), put('mushtall', 76, 124), put('mushbrown', 6, 146), put('gardenbird', 90, 128), put('rosepot', 206, 128), put('morels', 62, 160), put('urn', 48, 128),
    // The tea party
    inside('table.check', 93, 228), inside('table.check', 123, 228), put('hedgegreen', 6, 206), put('stump', 20, 230), put('mushbrown', 178, 210), put('mushtall', 192, 216), put('violets', 196, 190), put('bluebells', 20, 262),
    // The fairy ring
    ...ring.map(([x, y], i) => put(['mushbrown', 'morels', 'mushtall'][i % 3]!, x, y)), put('petals', 52, 330),
    // The pond of princes, and the way out
    ...line('pads', 284, [178, 208]), put('lilies', 196, 304), put('reed', 212, 270), put('stumplet', 150, 268), put('grassarch', 194, 366), put('mosslog', 140, 338), put('mushtall', 162, 330), put('mushbrown', 172, 334), put('clover', 100, 366), put('orchid', 216, 326), put('chestnut', 72, 436), put('oakwide', 176, 462), put('mushtall', 66, 462),
  ],
  food: [put('cakestand', 108, 218), inside('coffee', 86, 208), inside('coffee', 130, 220), inside('meal', 126, 206), inside('donuts', 88, 224)],
  life: [live('frog', 178, 282), live('frog', 204, 296), live('butterflyblue', 80, 176), live('butterflyred', 150, 320), live('cat', 150, 250), live('butterflyblue', 206, 222), live('lantern', 160, 148)],
  seats: [
    goes(sit(22, 142, { look: 'read', face: 'south' }, [[36, 154]], pages, wave, humming), cake),
    goes(sit(116, 126, stand, [[116, 148]], peekaboo, busy('🐛', '🍃'), dig('🍄', '🐌', '🐞')), wood),
    goes(sit(186, 146, stand, [[186, 156]], clouds, wave, sniff), door, pond),
    goes(sit(92, 186, behind, [[72, 184], [54, 214]], tea, busy('🎩', '😂')), door),
    goes(sit(126, 186, behind, [[150, 188], [158, 232], [130, 254]], tea, nap), pond),
    goes(sit(62, 214, { look: 'seat', face: 'east' }, [[58, 236]], tea, busy('🐇', '⏰')), wood),
    goes(sit(156, 214, { look: 'seat', face: 'west' }, [[152, 244], [130, 254]], tea, enjoy('🍰')), pond, wood),
    goes(sit(32, 318, stand, [[52, 300], [84, 288]], dance(0), spell), cake),
    goes(sit(74, 336, stand, [[94, 330]], dance(1), spell), cake, pond),
    sit(150, 300, { look: 'sit', face: 'east' }, [[136, 304]], leap, humming),
    goes(sit(112, 366, stand, [[116, 372]], dig('🍄', '🐛'), sniff, wave), door),
    goes(sit(168, 362, stand, [[164, 370]], peekaboo, wave, busy('🧹', '😌')), pond, cake),
  ],
  ways: [
    [[104, 480], [112, 420], [118, 350], [112, 300], [112, 262], [58, 240], [44, 208], [40, 170], [72, 148], [130, 150], [232, 158]], [[58, 138], [60, 154]], [[108, 252], [112, 262]], [[130, 254], [112, 262]], [[118, 350], [130, 356], [164, 370], [232, 370]], [[148, 286], [136, 304], [113, 304]], [[84, 288], [112, 292]], [[94, 330], [116, 336]],
  ],
  rhythm: { stay: [20, 54], pace: 36, up: 3, strangers: [12, 24] },
  passers: [
    { way: [[232, 158], [130, 150], [72, 148], [40, 170], [44, 208], [58, 240], [112, 262], [112, 300], [118, 350], [104, 480]], stops: { 6: () => [s(1500, { face: 'north', feeling: '🫖' }), s(1500, { face: 'north', move: 'hops', feeling: '👋' })] }, pace: 36 },
    { way: [[232, 370], [164, 370], [118, 350], [112, 300], [84, 288]], stops: { 4: (random) => [...dance(2)(random), s(1500, { move: 'giggle', feeling: '🧚' })] }, pace: 40 },
  ],
  scenes: [change, glowworms, choir],
};
