import { gate, building, flow, goes, line, live, patch, put, run, sandFloor, sit, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, dig, enjoy, fish, humming, nap, s, scroll, wave } from './acts';
import { at, claps, sees, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

const lookout: Act = (random) => [
  s(4600 + random() * 2500, { feeling: '🔭' }), s(1500, { face: 'east', move: 'hops', feeling: pick(random, ['🐳', '⛵', '🐬']) }), s(3400 + random() * 2000, { move: 'nod', feeling: 'sleepy' }), s(460, { move: 'startle', feeling: '😳' }), s(1300, { move: 'hops', feeling: '👋' }),
];
// The gull is faster every time.
const gull: Act = (random) => [s(2600 + random() * 1500, { move: 'munch', feeling: '🍟' }), s(460, { move: 'startle', feeling: 'oh' }), s(1500, { move: 'shrink', feeling: '😤' }), s(1300, { move: 'giggle', feeling: '😅' })];
const volley = (first: boolean): Act => (random) => [
  ...(first ? [] : [s(760)]), ...times(4, (): Step[] => [s(620, { move: 'hop', feeling: '🏐' }), s(900 + random() * 400)]),
  ...(random() < 0.4 ? [s(1500, { move: 'flop', feeling: '😵' })] : []), s(1300, { move: 'hops', feeling: pick(random, ['🎉', '😤', '😆']) }),
];
const sunbathe: Act = (random) => [s(4200 + random() * 2500, { feeling: '😎' }), s(2600, { move: 'nod', feeling: 'sleepy' }), s(1300, { move: 'stretch', feeling: '🥵' }), s(3000, { feeling: '🧴' })];
const drink: Act = (random) => [s(3400 + random() * 2000, { move: 'munch', feeling: '🍹' }), s(1400, { face: 'south', move: 'giggle', feeling: pick(random, ['😆', '🥴', 'love']) }), s(3000 + random() * 2000, { move: 'sway', feeling: 'music' })];
const splash: Act = (random) => [s(3600 + random() * 2000, { move: 'sway' }), s(1500, { move: 'hops', feeling: '💦' }), s(3200 + random() * 1500, { move: 'sway', feeling: 'music' }), s(1500, { move: 'giggle', feeling: pick(random, ['🐠', '😆', '🌊']) })];
const toes = trip(116, 216, () => [s(1700, { face: 'north', feeling: '🌊' }), s(520, { face: 'north', move: 'startle', feeling: '🥶' }), s(1700, { move: 'shiver', feeling: '😂' })]);
const shells = trip(126, 262, dig('🐚', '⭐', '🦀'), busy('🐚', '👂'));
const bar = trip(136, 368, () => [s(1700, { face: 'east', feeling: '🍍' }), s(1300, { face: 'east', move: 'hops', feeling: '🍹' })], () => [s(5200, { move: 'munch', feeling: '🍹' }), s(1300, { feeling: '😌' })]);
const view = trip(108, 108, () => [s(2600, { face: 'north', feeling: '🌅' }), s(1500, { face: 'north', move: 'sway', feeling: '😌' })]);

// The biggest wave of the summer against one sandcastle and the person in front of it.
const bigWave = (): Scene => {
  const land = 5600, front: [number, number][] = [[214, 262], [192, 256], [170, 250], [150, 240], [132, 222], [112, 198]];
  const cheer = (late: number, face: 'north' | 'east' | 'south' = 'east') => at(1700 + late, [s(1200, { look: 'stand', face: 'north', feeling: '🌊' }), s(land - 2900 - late, { look: 'stand', face, move: 'shiver', feeling: '😱' }), s(1900, { look: 'stand', face, move: 'startle', feeling: '😮' }), s(2600, { look: 'stand', face, move: 'hops', feeling: '👏' })]);
  return {
    name: 'big wave',
    cast: {
      6: [s(900, { feeling: '🔭' }), s(700, { look: 'stand', move: 'startle', feeling: '🌊' }), s(land - 1600, { look: 'stand', move: 'hops', feeling: '📣' }), s(2400, { look: 'stand', face: 'east', feeling: '😮' }), s(2600, { look: 'stand', move: 'hops', feeling: '👍' })],
      9: [s(1700, { move: 'dig' }), s(900, { look: 'stand', face: 'north', feeling: '👀' }), s(600, { look: 'stand', face: 'north', move: 'startle', feeling: '😱' }), ...walk([[142, 304], [142, 268]], 60), s(land - 3900, { look: 'stand', face: 'north', move: 'shiver', feeling: '✋' }), s(1600, { look: 'stand', face: 'north', move: 'wobble', feeling: '💦' }), s(1200, { look: 'stand', face: 'east', feeling: '👀' }), s(2400, { look: 'stand', move: 'hops', feeling: '🏆', spark: true }), ...walk([[142, 268], [142, 304]], 40), s(1300, { feeling: '🏰' })],
      5: [s(2200, { move: 'sway' }), s(1200, { face: 'north', feeling: '🌊' }), s(land - 3400, { move: 'hops', feeling: '🤩' }), s(2600, { spin: true, move: 'bounce', feeling: '🏄' }), s(1700, { move: 'giggle', feeling: '😵‍💫' })],
      3: [s(1900), s(1100, { face: 'north', feeling: '😨' }), s(land - 3000, { move: 'shrink', feeling: '🙈' }), s(2600, { move: 'bounce', feeling: '😱' }), s(1700, { move: 'shiver', feeling: '💦' })],
      0: cheer(0), 1: cheer(200), 2: cheer(400, 'south'), 4: cheer(700), 7: cheer(500), 8: cheer(900), 10: cheer(600, 'north'), 11: cheer(800, 'north'),
    },
    things: [...front.map(([x, y], i): Thing => ({ emoji: '🌊', at: [[1500 + i * 60, x + 10, y - 170], [land - 900, x + 4, y - 40], [land, x, y + 4], [land + 900, x - 2, y + 10], [land + 2600, x + 6, y - 60]] })), ...[[150, 246], [168, 254], [128, 232]].map(([x, y], i): Thing => ({ emoji: '💦', at: [[land + i * 120, x!, y!], [land + 500 + i * 120, x! - 6, y! - 26], [land + 1100 + i * 120, x! - 12, y! + 6]] }))],
  };
};
// Everybody on the beach can see it, except for the one person floating right in front of it.
const whale = (): Scene => {
  const up = 2600, turn = 8800;
  const points = (late: number, face: 'north' | 'east' | 'south' | 'west') => at(up + late, [s(700, { look: 'stand', face, move: 'startle', feeling: '😮' }), s(turn - up - late - 700, { look: 'stand', face, move: 'hops', feeling: pick(Math.random, ['👉', '👋', '🐳']) }), s(1500, { look: 'stand', face, move: 'giggle', feeling: '😂' }), s(2400, { look: 'phone', face: 'south', feeling: '📸' })]);
  return {
    name: 'whale',
    cast: {
      5: [s(up + 900, { move: 'sway', feeling: 'music' }), s(2200, { face: 'west', move: 'hops', feeling: '👋' }), s(turn - up - 3100, { face: 'south', move: 'hops', feeling: '😊' }), s(900, { face: 'east', feeling: '👀' }), s(700, { face: 'east', move: 'startle', feeling: '😱' }), s(1700, { face: 'east', feeling: '🐳' }), s(2600, { face: 'east', move: 'sway', feeling: 'love' })],
      3: [s(up, { move: 'dig' }), s(700, { face: 'west', move: 'startle', feeling: '🐳' }), s(turn - up - 700, { face: 'west', move: 'shrink', feeling: '🤫' }), s(1500, { move: 'bounce', feeling: '💦' }), s(1900, { move: 'giggle', feeling: '😂' })],
      0: points(100, 'east'), 1: points(200, 'east'), 2: points(0, 'south'), 4: points(900, 'east'), 6: points(300, 'east'), 7: points(700, 'east'), 8: points(1000, 'north'), 9: points(500, 'north'), 10: points(800, 'north'), 11: points(1100, 'north'),
    },
    things: [
      { emoji: '🐳', at: [[up - 900, 222, 176], [up, 164, 172], [turn + 900, 162, 170], [turn + 3600, 160, 172], [turn + 5200, 228, 182]] },
      ...[0, 1, 2, 3].map((i): Thing => ({ emoji: '💦', at: [[up + 700 + i * 1900, 164, 160], [up + 1300 + i * 1900, 164 + (i % 2 ? 7 : -7), 136], [up + 2000 + i * 1900, 164 + (i % 2 ? 12 : -12), 158]] })), { emoji: '💗', at: [[turn + 2200, 150, 172], [turn + 3600, 150, 140]] },
    ],
  };
};
// Match point. The ball goes over the net, over the beach, over the sea, and comes back by boat.
const final = (): Scene => {
  const beat = 900, first = 1500, top: Point = [48, 250], low: Point = [74, 316];
  const hits = Array.from({ length: 6 }, (_, i) => first + i * beat), smash = hits[5]! + beat, boat = smash + 1500, back = boat + 1900, bed = back + 1400, end = bed + 2900;
  const rally = (odd: number): Step[] => hits.flatMap((_, i): Step[] => [i % 2 === odd ? s(beat, { move: 'hop', feeling: undefined }) : s(beat, {})]);
  const fans = (late: number, face: 'north' | 'south' | 'east' | 'west') => at(first + late, [s(smash - first - late, { look: 'stand', face, move: 'sway', feeling: '👀' }), s(1500, { look: 'stand', face: 'north', feeling: '😮' }), s(end - smash - 1500, { look: 'stand', face, move: 'giggle', feeling: '😂' }), s(2400, { look: 'stand', face, move: 'hops', feeling: '👏' })]);
  return {
    name: 'final',
    cast: {
      8: [s(first, { feeling: '🏐' }), ...rally(0), s(500, { move: 'startle', feeling: '😱' }), s(end - smash - 500, { face: 'north', move: 'hops', feeling: '👋' }), s(900, { move: 'hop', feeling: '🏐' }), s(2400, { face: 'south', move: 'hops', feeling: '🏆', spark: true })],
      7: [s(first, { feeling: '😤' }), ...rally(1), s(700, { move: 'hop', feeling: '💥', spark: true }), s(1900, { face: 'east', move: 'shrink', feeling: '😳' }), s(end - smash - 2600, { face: 'east', feeling: '🙏' }), s(900), s(2400, { move: 'giggle', feeling: '😅' })],
      3: [s(boat, { move: 'dig' }), s(1100, { look: 'stand', move: 'flop', feeling: '💫' }), s(800, { look: 'stand', face: 'west', feeling: '🏐' }), s(600, { look: 'stand', face: 'west', move: 'sneeze' }), s(2200, { look: 'stand', face: 'west', move: 'hops', feeling: '💪' })],
      4: [s(bed, { move: 'nod', feeling: 'sleepy' }), s(600, { move: 'startle', feeling: '💫' }), s(1300, { look: 'stand', feeling: '😠' }), s(500, { look: 'stand', face: 'south', feeling: '🏐' }), s(500, { look: 'stand', move: 'sneeze' }), s(1900, { move: 'stretch', feeling: '😎' })],
      6: fans(300, 'south'), 9: fans(200, 'west'), 10: fans(500, 'west'), 11: fans(700, 'west'), 5: sees(boat, 'east', '🏐', '😂'), 1: sees(smash + 300, 'south', '👀', '😂'), 0: sees(smash + 500, 'east', '👀', '😆'), 2: claps(boat + 200, 'south', '😂'),
    },
    things: [{ emoji: '🏐', at: [[600, low[0], low[1]], ...hits.flatMap((ms, i): [number, number, number][] => { const from = i % 2 ? top : low, to = i % 2 ? low : top; return [[ms, from[0], from[1]], [ms + beat / 2, (from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 34]]; }), [smash, top[0], top[1]], [smash + 750, 120, 128], [boat, 178, 180], [boat + 500, 186, 196], [back, 176, 186], [back + 700, 100, 120], [bed, 24, 180], [bed + 600, 36, 200], [bed + 2300, 30, 186], [end - 100, low[0], low[1] - 4], [end + 2600, low[0] + 8, low[1] + 20]] }],
  };
};

// One long beach with the sea around the corner: the pier runs out to the lighthouse, the net stands in the sand, and
// the bar under the palms is as far from the water as it gets.
export const pier: Place = {
  ground: '#FFE5A6', path: '#FFF1BE', callers: ['🍹', '💌', '🐚', '🍦'],
  floors: [sandFloor],
  strips: [
    patch('water', [-8, -8], [224, -8], [224, 262], [196, 258], [170, 250], [148, 236], [130, 216], [112, 190], [90, 168], [60, 154], [26, 148], [-8, 150]),
    run('wood', 20, [8, 108], [152, 108]), run('wood', 18, [58, 108], [58, 172]), ...gate(110), flow('path', 9, [58, 172], [58, 236], [96, 252], [120, 286], [122, 340], [112, 400], [108, 480]), flow('path', 9, [60, 240], [30, 246], [-10, 244]), run('track', 1.6, [12, 262], [104, 262], [104, 350], [12, 350], [12, 262]),
  ],
  pieces: [
    // On the water
    building('beacon', 184, 128), put('searock', 190, 140), put('rock', 156, 132), put('rock', 212, 150), put('skiff', 92, 70), ...line('lanternpost', 100, [14, 58, 110]), put('barrel', 12, 118), put('catch', 64, 122), put('lifebuoys', 76, 164),
    // The beach
    put('sun', 0, 206), put('sunbedblue', 26, 220), put('beachgate', 58, 196), put('guardchair', 98, 238), put('shell', 78, 240), put('starfish', 136, 250),
    put('netleft', 44, 304), put('netright', 76, 304), put('ballbeach', 98, 340), put('sandpalace', 170, 300), put('bucket', 156, 306), put('spade', 196, 306), put('towelgreen', 24, 372),
    // The bar
    put('bamboobar', 180, 362), ...line('seaseat', 366, [150, 204]), put('palm', 6, 384), put('boxes', 216, 372), ...line('palm', 438, [70]), ...line('palm', 444, [150, 200]), ...line('palm', 474, [174, 214]),
  ],
  life: [live('buoy', 122, 78), live('gull', 34, 78), live('flamingo', 138, 201), live('boat', 180, 216), live('crab', 120, 306), live('gull', 24, 366)],
  traffic: [{ y: 70, cars: ['skiff'] }],
  seats: [
    goes(sit(32, 110, { look: 'sit', face: 'west' }, [[42, 108]], fish, humming), toes),
    goes(sit(84, 112, stand, [[84, 108]], gull, wave, fish), bar),
    goes(sit(132, 112, stand, [[132, 108]], lookout, busy('⚓', '🐬')), shells),
    sit(180, 208, { look: 'seat', face: 'west', tuck: 6 }, [[180, 208]], fish, splash, humming),
    goes(sit(26, 212, { ...stand, tuck: 3 }, [[42, 226]], sunbathe, nap, enjoy('🍦')), toes, bar),
    sit(138, 202, { ...stand, tuck: 9 }, [[138, 202]], splash, sunbathe),
    sit(96, 217, { ...stand, tuck: 7 }, [[118, 238]], lookout, scroll),
    goes(sit(48, 280, stand, [[108, 280]], volley(true), wave), toes),
    goes(sit(74, 344, across, [[110, 350]], volley(false), wave), bar),
    goes(sit(142, 304, { look: 'sit', face: 'east' }, [[128, 292]], dig('🐚', '🦀', '🏴‍☠️'), busy('🏰', '😊')), shells, toes),
    goes(sit(152, 367, across, [[138, 372]], drink, busy('🍍', '🥥')), view),
    goes(sit(204, 370, across, [[180, 376]], drink, humming, scroll), shells),
  ],
  ways: [
    [[16, 108], [58, 108], [146, 108]], [[58, 108], [58, 174], [58, 236], [96, 252], [118, 280], [122, 340], [112, 400], [108, 480]], [[60, 240], [42, 240], [-16, 244]], [[42, 226], [42, 240]], [[118, 238], [106, 256]], [[116, 216], [118, 238], [126, 262], [118, 280]], [[122, 340], [136, 368], [180, 376]],
  ],
  rhythm: { stay: [22, 54], pace: 36, up: 3, strangers: [8, 18] },
  passers: [
    { way: [[-16, 244], [58, 240], [96, 252], [118, 280], [122, 340], [112, 400], [108, 480]], stops: { 3: () => [s(1700, { face: 'west', feeling: '🏐' })] }, pace: 38 },
    { way: [[108, 480], [122, 340], [118, 280], [96, 252], [58, 236], [58, 108], [108, 108], [58, 108], [58, 236], [-16, 244]], stops: { 6: () => [s(2600, { face: 'north', feeling: '🌅' }), s(1300, { move: 'sway', feeling: '😌' })] }, pace: 40 },
    { way: [[-16, 244], [58, 240], [96, 252], [118, 280], [122, 340], [108, 480]], pace: 88 },
  ],
  scenes: [bigWave, whale, final],
};
